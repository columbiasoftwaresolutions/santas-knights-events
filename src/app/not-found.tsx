import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

// Every address that leads nowhere: a mistyped link, and an event or ticket that is gone or hidden
// (`load` in src/server/db.ts calls notFound() for those). It says only what can be known here.
export default function NotFound() {
  return (
    <main className="shell flex-1 page-y">
      <p className="type-label text-muted-foreground">404</p>
      <h1 className="mt-2 type-title">Nothing at this address.</h1>
      <p className="mt-4 type-prose text-muted-foreground">
        The link may be out of date or mistyped, or the organizer took the event down.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/" className={buttonVariants()}>
          See this week
        </Link>
        <Link href="/tickets" className="inline-block py-2 link">
          My events
        </Link>
      </div>
    </main>
  );
}
