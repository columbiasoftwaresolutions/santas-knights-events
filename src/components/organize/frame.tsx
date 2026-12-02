import { Suspense, type ReactNode } from "react";

// The frame of an organizer page. What is inside depends on who is signed in, so it streams in.
// Each page has its own, because a boundary in the layout would hold up links between the pages.
export function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>{children}</Suspense>
    </main>
  );
}
