import type { Metadata } from "next";
import { Suspense } from "react";

import { CredentialsForm } from "@/components/credentials-form";
import { localPath } from "@/lib/local-path";

export const metadata: Metadata = { title: "Sign in" };

// Why the visitor was sent here, read from the page they go back to afterwards.
function purpose(next: string) {
  if (next.startsWith("/e/") && next.endsWith("#report"))
    return "Sign in to report an event to Santa’s Knights.";
  if (next.startsWith("/e/")) return "Sign in to RSVP. You will come straight back to the event.";
  if (next.startsWith("/organize")) return "Sign in to list an event and run its door.";
  if (next.startsWith("/tickets")) return "Sign in to see your tickets and waitlists.";
  if (next.startsWith("/check-in/")) return "Sign in to check this ticket in.";
  return "One account keeps your tickets and lets you list events.";
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="shell flex-1 page-y">
      <h1 className="type-title">Sign in</h1>
      <Suspense>
        {searchParams.then(({ next }) => {
          const path = localPath(next);
          return (
            <>
              <p className="mt-3 max-w-sm text-balance text-muted-foreground">{purpose(path)}</p>
              <div className="mt-6">
                <CredentialsForm mode="sign-in" next={path} />
              </div>
            </>
          );
        })}
      </Suspense>
    </main>
  );
}
