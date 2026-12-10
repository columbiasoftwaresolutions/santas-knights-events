import type { Metadata } from "next";
import { Suspense } from "react";

import { CredentialsForm } from "@/components/credentials-form";
import { localPath } from "@/lib/local-path";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <main className="shell flex-1 page-y">
      <h1 className="type-title">Create an account</h1>
      <p className="mt-3 max-w-sm text-balance text-muted-foreground">
        It is free, like everything here. An email and a password are all we ask for. You add a name
        when you RSVP to an event.
      </p>
      <div className="mt-6">
        <Suspense>
          {searchParams.then(({ next }) => (
            <CredentialsForm mode="sign-up" next={localPath(next)} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}
