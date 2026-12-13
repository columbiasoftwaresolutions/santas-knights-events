import Link from "next/link";

import { addWalkInAction, checkInAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { longDate, spots, timeRange } from "@/components/organize/format";
import { Roster } from "@/components/organize/roster";
import { buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EventPage, RosterEntry } from "@/lib/events/schema";

// The door for one date: who is in, who is coming, then a way to add a walk-in. `path` is this
// page, `returnTo` is this page as it was opened, and `event` is known only when the link named it.
export function DoorView({
  meetingId,
  path,
  returnTo,
  entries,
  event,
}: {
  meetingId: string;
  path: string;
  returnTo: string;
  entries: RosterEntry[];
  event: EventPage | undefined;
}) {
  const offering = event?.offerings.find(({ meetings }) =>
    meetings.some((date) => date.id === meetingId),
  );
  const date = offering?.meetings.find(({ id }) => id === meetingId);

  const confirmed = entries.filter((entry) => entry.status === "confirmed");
  const present = confirmed.filter((entry) => entry.checkedIn).length;

  return (
    <>
      {event && date && (
        <Link
          href={`/organize/events/${event.id}`}
          className="-my-2 inline-block py-2 text-sm link"
        >
          {event.title}
        </Link>
      )}
      <h1 className="mt-3 type-title">Door</h1>
      {date && (
        // The line breaks between the day and the time, not in the middle of the date.
        <p className="mt-3 type-subhead">
          <span className="inline-block">{longDate(date.day)},</span>{" "}
          <span className="inline-block">{timeRange(date)}</span>
        </p>
      )}
      {date?.cancelled && (
        <p className="mt-1 font-semibold text-destructive">This date is cancelled.</p>
      )}
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="type-figure">
          {present} of {confirmed.length}
        </span>{" "}
        <span className="text-muted-foreground">
          checked in, {entries.length - confirmed.length} waitlisted
          {offering?.capacity ? `, ${spots(offering.capacity)}` : ""}
        </span>
      </p>
      {/* The walk-in form is under the list, so a queue of tickets comes first. */}
      <p className="mt-1">
        <a href="#walk-in" className="inline-block py-2 text-sm link">
          Add a walk-in
        </a>
      </p>

      <Roster
        people={entries.map(({ registrationId, name, status, walkIn, checkedIn }) => ({
          registrationId,
          name,
          status,
          walkIn,
          checkedIn,
          toggle: checkInAction.bind(null, returnTo, registrationId, meetingId, !checkedIn),
        }))}
      />

      <section id="walk-in" className="mt-10 scroll-mt-4 sm:mt-12">
        <h2 className="border-t-2 border-ink pt-4 type-heading">Add a walk-in</h2>
        <div className="mt-3">
          <ActionForm action={addWalkInAction.bind(null, meetingId)} submit="Add and check in" row>
            <div className="min-w-48 flex-1">
              <Field>
                <Label htmlFor="walk-in-name">Name</Label>
                <Input id="walk-in-name" name="name" required maxLength={80} autoComplete="off" />
              </Field>
            </div>
          </ActionForm>
        </div>
      </section>

      <div className="mt-10 sm:mt-12">
        <a href={`${path}/roster.csv`} className={buttonVariants({ variant: "outline" })}>
          Download CSV
        </a>
      </div>
    </>
  );
}
