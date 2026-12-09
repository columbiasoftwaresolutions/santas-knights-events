import Link from "next/link";

import { dayNumber } from "@/lib/dates";
import type { CalendarMonth } from "@/lib/events/calendar";
import { timeRange } from "@/lib/events/display";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Days outside the month, as one empty cell.
function Blank({ span }: { span: number }) {
  return <td colSpan={span} aria-hidden="true" className="border border-border" />;
}

// A month grid per month with a sign-up. Each date links to its event page.
export function RegisteredCalendar({ months, today }: { months: CalendarMonth[]; today: string }) {
  return (
    <section aria-label="Calendar" className="space-y-6">
      {months.map((month) => (
        <div key={month.key}>
          <h2 className="font-heading text-xl font-bold">{month.label}</h2>
          <table className="mt-2 w-full table-fixed border-collapse text-sm">
            <thead>
              <tr>
                {WEEKDAYS.map((d) => (
                  <th key={d} scope="col" className="pb-1 text-left text-xs text-muted-foreground">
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
                      const entries = month.entries[day] ?? [];
                      return (
                        <td
                          key={day}
                          aria-current={day === today ? "date" : undefined}
                          className="h-20 border border-border bg-card p-1 align-top aria-[current=date]:bg-accent"
                        >
                          <span
                            className={
                              day < today
                                ? "text-xs text-muted-foreground"
                                : "text-xs font-semibold"
                            }
                          >
                            {dayNumber(day)}
                          </span>
                          <ul className="mt-1 space-y-1">
                            {entries.map((entry) => (
                              <li key={`${entry.slug}-${entry.startTime}`}>
                                <Link
                                  href={`/e/${entry.slug}`}
                                  className="block truncate text-xs font-semibold text-primary hover:underline"
                                >
                                  <span className="sr-only">
                                    {timeRange(entry.startTime, null)}{" "}
                                  </span>
                                  {entry.title}
                                  {entry.waitlisted && " (waitlist)"}
                                </Link>
                              </li>
                            ))}
                          </ul>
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
    </section>
  );
}
