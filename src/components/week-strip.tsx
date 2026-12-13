import Link from "next/link";

import { addDays, dayNumber, longDay, weekdayShort } from "@/lib/dates";
import type { DirectoryEvent } from "@/lib/events/directory";
import { toggleHref } from "@/lib/events/params";
import type { Filters } from "@/lib/events/schema";

export function WeekStrip({
  today,
  listings,
  filters,
}: {
  today: string;
  listings: readonly DirectoryEvent[];
  filters: Filters;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const counts = days.map((day) => listings.filter((l) => l.day === day).length);
  const peak = Math.max(1, ...counts);

  return (
    <nav aria-label="Pick a day" className="grid grid-cols-7 border-y-2 border-ink">
      {days.map((day, i) => {
        const count = counts[i]!;
        const selected = filters.day === day;
        return (
          <Link
            key={day}
            href={toggleHref(filters, "day", day)}
            aria-label={`${longDay(day)}, ${count} ${count === 1 ? "event" : "events"}`}
            aria-current={selected ? "date" : undefined}
            className={`group relative flex min-h-24 flex-col items-center gap-1 border-l border-rule px-1 py-3 transition-colors duration-150 first:border-l-0 focus-visible:z-10 active:bg-accent sm:min-h-28 sm:items-start sm:px-3 ${
              selected ? "bg-accent" : "hover:bg-accent"
            }`}
          >
            {/* The red bar of the selected day. On the other days it is drawn in from the left when
                the day is pointed at, focused or pressed: a preview of what choosing it does. */}
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1 origin-left bg-primary transition-transform duration-200 ease-out ${
                selected
                  ? ""
                  : "scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 group-active:scale-x-100"
              }`}
            />
            <span
              className={
                selected ? "text-xs font-bold" : "text-xs font-semibold text-muted-foreground"
              }
            >
              {i === 0 ? "Today" : weekdayShort(day)}
            </span>
            <span className={count > 0 ? "type-figure" : "type-figure text-muted-foreground"}>
              {dayNumber(day)}
            </span>
            <span className="mt-auto text-xs text-muted-foreground" aria-hidden="true">
              {count}
              <span className="hidden sm:inline"> {count === 1 ? "event" : "events"}</span>
            </span>
            <svg className="h-1 w-full text-primary" aria-hidden="true">
              <rect width="100%" height="100%" className="fill-rule" />
              <rect width={`${(100 * count) / peak}%`} height="100%" fill="currentColor" />
            </svg>
          </Link>
        );
      })}
    </nav>
  );
}
