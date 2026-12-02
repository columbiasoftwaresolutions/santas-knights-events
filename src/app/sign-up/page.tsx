import type { Metadata } from "next";
import { Suspense } from "react";

import { CredentialsForm } from "@/components/credentials-form";
import { localPath } from "@/lib/local-path";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <h1 className="display text-4xl sm:text-5xl">Create an account</h1>
      <div className="mt-8">
        <Suspense>
          {searchParams.then(({ next }) => (
            <CredentialsForm mode="sign-up" next={localPath(next)} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}
