import Link from "next/link";

import { checkInAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { longDate, timeRange } from "@/components/organize/format";
import { nyToday } from "@/lib/dates";
import type { Meeting, RosterEntry } from "@/lib/events/schema";

// A scanned ticket as the organizer sees it. `date` is the date being checked in to, `dates` are
// the live ones, `chosen` is the date picked in the URL, and `here` is this page with that date.
export function CheckInView({
  path,
  here,
  chosen,
  ticket,
  dates,
  date,
  checkedIn,
}: {
  path: string;
  here: string;
  chosen: string | undefined;
  ticket: { title: string; entry: RosterEntry };
  dates: Meeting[];
  date: Meeting | undefined;
  checkedIn: boolean;
}) {
  const { entry } = ticket;

  return (
    <>
      <p className="text-sm font-semibold text-muted-foreground">{ticket.title}</p>
      <h1 className="display mt-1 text-4xl sm:text-5xl">{entry.name}</h1>
      {date ? (
        <p className="mt-3 font-heading text-lg font-bold">
          {longDate(date.day)}, {timeRange(date)}
        </p>
      ) : (
        <p className="mt-3 font-semibold">
          {chosen && dates.length > 0
            ? "That date is no longer on. Pick one below."
            : "Every date is cancelled."}
        </p>
      )}
      {date && date.day !== nyToday() && <p className="mt-1 font-semibold">This is not today.</p>}
      {entry.status === "waitlisted" ? (
        <p className="mt-4 font-semibold">On the waitlist, so there is no seat to check in to.</p>
      ) : (
        date && (
          <div className="mt-6 flex flex-col gap-3">
            {checkedIn && <p className="font-semibold text-green">Checked in</p>}
            <ActionForm
              action={checkInAction.bind(null, here, entry.registrationId, date.id, !checkedIn)}
              submit={checkedIn ? "Undo check-in" : "Check in"}
              variant={checkedIn ? "outline" : "default"}
            />
          </div>
        )
      )}
      {dates.length > (date ? 1 : 0) && (
        <section className="mt-10">
          <h2 className="border-b-2 border-ink pb-2 font-heading text-xl font-bold">
            {date ? "Other dates" : "Dates"}
          </h2>
          <ul className="divide-y divide-rule border-b border-rule">
            {dates
              .filter((other) => other.id !== date?.id)
              .map((other) => (
                <li key={other.id} className="py-3 text-sm">
                  <Link
                    href={`${path}?date=${other.id}`}
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    {longDate(other.day)}, {timeRange(other)}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}
