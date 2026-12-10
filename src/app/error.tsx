"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

// Shown when any page fails to render: the directory, an event, a ticket, the door. It claims
// nothing it cannot know, and never falls back to invented data.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="shell flex-1 page-y">
      {/* An error boundary cannot export metadata, and a page that failed may have set no title. */}
      <title>This page did not load · Santa’s Knights</title>
      <h1 className="type-title">This page did not load.</h1>
      <p className="mt-4 type-prose text-muted-foreground">
        Something went wrong on our side. Try again in a minute.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        {/* retry() fetches the page again; reset() would only draw the same failed result. */}
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/" className="inline-block py-2 link">
          Back to this week
        </Link>
      </div>
    </main>
  );
}
