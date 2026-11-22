import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Submit an event" };

// Placeholder while the submission form is being built.
export default function SubmitPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <h1 className="display text-4xl sm:text-5xl">Submit an event</h1>
      <p className="mt-4 max-w-prose text-muted-foreground">
        This page is not built yet. It will hold the form organizers use to send in a class or event
        for review.
      </p>
      <p className="mt-6">
        <Link href="/" className="font-semibold text-primary underline underline-offset-4">
          Back to events
        </Link>
      </p>
    </main>
  );
}
