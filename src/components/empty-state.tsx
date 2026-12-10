import Link from "next/link";

import { longDay } from "@/lib/dates";
import { activeFilters } from "@/lib/events/active-filters";
import { hrefFor } from "@/lib/events/params";
import type { Filters } from "@/lib/events/schema";

import { buttonVariants } from "./ui/button";

// What came up empty, and the one line under it that says what to do next. Every sentence has to
// be true of what was searched: "this week" only when the whole week came up empty.
function words(
  filters: Filters,
  filterCount: number,
  failed: boolean,
  otherDays: boolean,
): { headline: string; helper: string | null } {
  // With no filter on, a failed read is the whole reason the list is empty.
  if (failed && filterCount === 0) {
    return { headline: "Events could not be loaded just now.", helper: "Try again in a minute." };
  }
  const day = filters.day ? longDay(filters.day) : null;
  // The rest of the week has matches, so the chosen day is what came up empty.
  if (day && otherDays) {
    if (filterCount === 1) {
      return {
        headline: `Nothing is listed for ${day}.`,
        helper: "Other days this week have events.",
      };
    }
    return {
      headline: `Nothing on ${day} matches ${filters.q ? `“${filters.q}”` : "those filters"}.`,
      helper: "Other days this week have events that do.",
    };
  }
  if (filters.q) {
    const reads = "Search reads the event name, the host, the activity and the place.";
    return {
      headline: `Nothing this week matches “${filters.q}”.`,
      helper:
        filterCount > 1
          ? `${reads} Try a shorter word, or take a filter off:`
          : `${reads} Try a shorter word.`,
    };
  }
  // A day alone, in a week with nothing listed at all.
  if (day && filterCount === 1) {
    return { headline: `Nothing is listed for ${day}.`, helper: null };
  }
  if (filterCount > 0) {
    return { headline: "Nothing this week matches those filters.", helper: "Take one off:" };
  }
  return {
    headline: "Nothing is listed for the next seven days.",
    helper:
      "Events come from organizers and from the public sources we check, so this page fills up as they post.",
  };
}

// Says what came up empty and offers to undo one filter at a time, so a visitor keeps the choices
// that were not the problem. With nothing listed and nothing filtered, it invites organizers.
// `failed` means a read was refused; `otherDays` means the rest of the week has matching events.
export function EmptyState({
  filters,
  failed = false,
  otherDays = false,
}: {
  filters: Filters;
  failed?: boolean;
  otherDays?: boolean;
}) {
  const active = activeFilters(filters);
  const { headline, helper } = words(filters, active.length, failed, otherDays);
  return (
    <div className="mt-6 border-t-2 border-ink py-8">
      <p className="type-subhead">{headline}</p>
      {helper && <p className="mt-3 max-w-prose text-muted-foreground">{helper}</p>}
      {active.length > 0 && (
        <ul className="mt-1 flex flex-col items-start text-sm">
          {active.map((a) => (
            <li key={a.key}>
              <Link
                href={hrefFor({ ...filters, [a.key]: undefined })}
                className="inline-block py-2 link"
              >
                Remove {a.label}
              </Link>
            </li>
          ))}
          {active.length > 1 && (
            <li>
              <Link href="/" className="inline-block py-2 link">
                Clear all filters
              </Link>
            </li>
          )}
        </ul>
      )}
      {active.length === 0 && !failed && (
        <>
          <p className="mt-6 max-w-prose">
            Run a free class, club or walk? List it and it shows up here.
          </p>
          <div className="mt-4">
            <Link href="/organize/new" className={buttonVariants({ variant: "outline" })}>
              List an event
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
