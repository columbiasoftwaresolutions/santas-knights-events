import Link from "next/link";

import { dayNumber } from "@/lib/dates";
import type { CalendarMonth } from "@/lib/events/calendar";
import { timeRange } from "@/lib/events/display";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Days outside the month, as one empty cell.
function Blank({ span }: { span: number }) {
  return <td colSpan={span} aria-hidden="true" className="border border-border" />;
}

// The square that stands for one date: solid when confirmed, hollow when waitlisted. The same
// mark as the tallies of the week strip. It turns to paper when its link inks in.
function Mark({ waitlisted }: { waitlisted: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        waitlisted
          ? "size-2.5 shrink-0 border-2 border-ink group-hover/entry:border-background group-active/entry:border-background"
          : "size-2.5 shrink-0 bg-ink group-hover/entry:bg-background group-active/entry:bg-background"
      }
    />
  );
}

// A small month grid per month with a ticket. A date is a mark, not a title: the lists beside the
// calendar carry the names. Each mark links to its event page and says the time and the title to
// a screen reader and on hover.
export function RegisteredCalendar({ months, today }: { months: CalendarMonth[]; today: string }) {
  const entries = months.flatMap((month) => Object.values(month.entries).flat());

  return (
    <section aria-label="Calendar">
      <div className="space-y-8">
        {months.map((month) => (
          <div key={month.key} className="first:border-t-2 first:border-ink first:pt-4">
            <h2 className="type-heading">{month.label}</h2>
            <table className="mt-3 w-full table-fixed border-collapse">
              <thead>
                <tr>
                  {WEEKDAYS.map((d) => (
                    <th
                      key={d}
                      scope="col"
                      className="px-1 pb-1 text-left type-label text-muted-foreground"
                    >
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {month.weeks.map((week) => (
                  <tr key={week.find(Boolean)}>
                    {week[0] === null && <Blank span={week.indexOf(week.find(Boolean) ?? null)} />}
                    {week
                      .filter((day): day is string => day !== null)
                      .map((day) => {
                        const dated = month.entries[day] ?? [];
                        return (
                          <td
                            key={day}
                            aria-current={day === today ? "date" : undefined}
                            className="h-14 border border-border bg-card align-top aria-[current=date]:bg-accent"
                          >
                            <span
                              className={
                                day < today
                                  ? "block px-1 pt-1 text-xs text-muted-foreground"
                                  : "block px-1 pt-1 text-xs font-semibold"
                              }
                            >
                              {dayNumber(day)}
                            </span>
                            {dated.length > 0 && (
                              // Side by side, so a day with two dates is no taller than the rest.
                              <ul className="flex flex-wrap">
                                {dated.map((entry) => (
                                  <li
                                    key={`${entry.slug}-${entry.startTime}`}
                                    className="min-w-5 flex-1"
                                  >
                                    {/* One date takes the whole width of the cell, 28px tall, so a
                                      thumb finds it. */}
                                    <Link
                                      href={`/e/${entry.slug}`}
                                      title={entry.title}
                                      className="group/entry flex h-7 items-center px-1 transition-colors duration-150 hover:bg-ink active:bg-ink"
                                    >
                                      <Mark waitlisted={entry.waitlisted} />
                                      <span className="sr-only">
                                        {timeRange(entry.startTime, null)} {entry.title}
                                        {entry.waitlisted && " (waitlist)"}
                                      </span>
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        );
                      })}
                    {week.at(-1) === null && week[0] !== null && (
                      <Blank span={week.length - 1 - week.findLastIndex((day) => day !== null)} />
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      {entries.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2.5 bg-ink" />
            Confirmed
          </span>
          {entries.some((entry) => entry.waitlisted) && (
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 border-2 border-ink" />
              Waitlisted
            </span>
          )}
        </p>
      )}
    </section>
  );
}
