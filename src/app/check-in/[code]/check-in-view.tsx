import Link from "next/link";

import { checkInAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { longDate, timeRange } from "@/components/organize/format";
import { nyToday } from "@/lib/dates";
import type { Meeting, RosterEntry } from "@/lib/events/schema";

// A scanned ticket as the organizer sees it: who, which date, and one button. `date` is the date
// being checked in to, `dates` are the live ones, `chosen` is the date picked in the URL, and
// `here` is this page with that date.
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
      <h1 className="mt-1 type-title">{entry.name}</h1>
      {date ? (
        // The line breaks between the day and the time, not in the middle of the date.
        <p className="mt-3 type-subhead">
          <span className="inline-block">{longDate(date.day)},</span>{" "}
          <span className="inline-block">{timeRange(date)}</span>
        </p>
      ) : (
        <p className="mt-3 font-semibold">
          {chosen && dates.length > 0
            ? "That date is no longer on. Pick one below."
            : "Every date is cancelled."}
        </p>
      )}
      {date && date.day !== nyToday() && (
        <p className="mt-1 font-semibold text-destructive">This is not today.</p>
      )}
      {entry.status === "waitlisted" ? (
        <p className="mt-4 font-semibold">On the waitlist, so there is no spot to check in to.</p>
      ) : (
        date && (
          // The one job of this screen, sized for a thumb.
          <div className="mt-8 flex max-w-sm flex-col gap-3">
            {checkedIn && <p className="type-heading text-green">Checked in</p>}
            <ActionForm
              action={checkInAction.bind(null, here, entry.registrationId, date.id, !checkedIn)}
              submit={checkedIn ? "Undo check-in" : "Check in"}
              variant={checkedIn ? "outline" : "default"}
              size="xl"
              wide
            />
          </div>
        )
      )}
      {dates.length > (date ? 1 : 0) && (
        <section className="mt-10 sm:mt-12">
          <h2 className="border-t-2 border-ink pt-4 type-heading">
            {date ? "Other dates" : "Dates"}
          </h2>
          <ul className="mt-2 divide-y divide-rule border-b border-rule">
            {dates
              .filter((other) => other.id !== date?.id)
              .map((other) => (
                <li key={other.id}>
                  <Link href={`${path}?date=${other.id}`} className="block py-3 text-sm link">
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
