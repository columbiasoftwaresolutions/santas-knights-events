"use server";

import { redirect } from "next/navigation";

import { localPath } from "@/lib/local-path";

import { makeClient } from "./supabase";
import { adminEnv } from "./supabase-env";
import { sessionClient } from "./supabase-session";

// What the form shows after a refused attempt. The email is kept, the password never is.
export interface CredentialsState {
  email: string;
  error?: string;
  field?: "email" | "password";
}

const UNAVAILABLE = "Accounts are not available right now. Try again later.";

function read(form: FormData) {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    email: text("email").trim(),
    password: text("password"),
    next: localPath(text("next")),
  };
}

export async function signIn(_: CredentialsState, form: FormData): Promise<CredentialsState> {
  const { email, password, next } = read(form);
  const supabase = await sessionClient();
  if (!supabase) return { email, error: UNAVAILABLE };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // One message for a wrong email and a wrong password.
    const wrong = error.status === 400;
    return { email, error: wrong ? "That email and password do not match." : UNAVAILABLE };
  }
  return redirect(next);
}

// The project cannot send confirmation emails yet, so the admin API creates the account as
// already confirmed. What follows from that:
//  - Emails are unverified: anyone can register an address they do not own.
//  - There is no password reset.
//  - Before Google or email-link sign-in is enabled, accounts made here must be deleted or their
//    emails verified. Otherwise someone who registered a stranger's address with a password keeps
//    access after the owner signs in with Google (account pre-hijacking).
export async function signUp(_: CredentialsState, form: FormData): Promise<CredentialsState> {
  const { email, password, next } = read(form);
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
    return { email, field: "email", error: "Enter an email address." };
  }
  if (password.length < 8) {
    return { email, field: "password", error: "Use at least 8 characters." };
  }

  const env = adminEnv();
  const supabase = await sessionClient();
  if (!env || !supabase) return { email, error: UNAVAILABLE };

  const { error } = await makeClient(env).auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) {
    switch (error.code) {
      case "email_exists":
      case "user_already_exists":
        return { email, field: "email", error: "This email has an account. Sign in instead." };
      case "weak_password":
        return { email, field: "password", error: "Choose a stronger password." };
      case "validation_failed":
      case "email_address_invalid":
        return { email, error: "That email or password cannot be used." };
      default:
        return { email, error: UNAVAILABLE };
    }
  }

  const signedIn = await supabase.auth.signInWithPassword({ email, password });
  return redirect(signedIn.error ? `/sign-in?next=${encodeURIComponent(next)}` : next);
}

export async function signOut() {
  const supabase = await sessionClient();
  // This device only. The cookies go even when Supabase cannot be reached.
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}
