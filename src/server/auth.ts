import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { sessionClient } from "./supabase-session";

// The one place the app asks who is signed in. Supabase Auth is behind it and can be
// replaced without touching anything else.
export interface Account {
  id: string;
  email: string;
}

// Waits for the request, so call it inside <Suspense>. The claims come from a token whose
// signature was checked, not from the cookie as sent. Null when signed out.
export const currentAccount = cache(async (): Promise<Account | null> => {
  // Checking a token reads the clock, which a prerender may not do.
  await connection();
  const supabase = await sessionClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return data?.claims.email ? { id: data.claims.sub, email: data.claims.email } : null;
});

// For pages and actions that need an account. `returnTo` is a path on this site.
export async function requireAccount(returnTo: string): Promise<Account> {
  return (await currentAccount()) ?? redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
}
