"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, signUp } from "@/server/auth-actions";

// Email and password, for both signing in and signing up. `next` is where to go afterwards.
export function CredentialsForm({ mode, next }: { mode: "sign-in" | "sign-up"; next: string }) {
  const isSignUp = mode === "sign-up";
  const [state, action, pending] = useActionState(isSignUp ? signUp : signIn, { email: "" });
  const error = (field: "email" | "password") => (state.field === field ? state.error : undefined);

  return (
    <form action={action} className="flex max-w-sm flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Field>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          aria-invalid={Boolean(error("email"))}
          aria-describedby="email-error"
        />
        <FieldError id="email-error">{error("email")}</FieldError>
      </Field>
      <Field>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          required
          minLength={isSignUp ? 8 : undefined}
          aria-invalid={Boolean(error("password"))}
          aria-describedby="password-help password-error"
        />
        {isSignUp && <FieldDescription id="password-help">At least 8 characters.</FieldDescription>}
        <FieldError id="password-error">{error("password")}</FieldError>
      </Field>
      {!state.field && <FieldError>{state.error}</FieldError>}
      <Button type="submit" disabled={pending}>
        {pending ? "One moment…" : isSignUp ? "Create account" : "Sign in"}
      </Button>
      <p className="text-sm text-muted-foreground">
        {isSignUp ? "Already have an account?" : "New here?"}{" "}
        <Link
          href={`/${isSignUp ? "sign-in" : "sign-up"}?next=${encodeURIComponent(next)}`}
          className="font-semibold text-primary underline underline-offset-4"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
