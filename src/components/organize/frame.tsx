import { Suspense, type ReactNode } from "react";

// The frame of an organizer page: the site's shell, with a list-width column at its left edge.
// What is inside depends on who is signed in, so it streams in. Each page has its own, because a
// boundary in the layout would hold up links between the pages.
export function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="shell flex-1 page-y">
      <div className="max-w-3xl">
        <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>{children}</Suspense>
      </div>
    </main>
  );
}
