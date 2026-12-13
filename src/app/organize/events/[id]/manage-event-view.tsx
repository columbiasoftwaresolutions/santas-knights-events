import Link from "next/link";

import {
  addDatesAction,
  cancelDateAction,
  cancelEventAction,
  moveDateAction,
  publishAction,
  setCapacityAction,
} from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { DateFields, DateListFields } from "@/components/organize/date-fields";
import {
  inReview,
  longDate,
  STATUS_LABEL,
  STATUS_VARIANT,
  timeRange,
} from "@/components/organize/format";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { shortDate } from "@/lib/dates";
import { timeRange as startLabel } from "@/lib/events/display";
import { currentOrNextMeeting } from "@/lib/events/meetings";
import type { EventPage, Meeting, Offering } from "@/lib/events/schema";

const SIGN_UP = {
  one_time: "One date",
  each_date: "People pick dates",
  course: "Course",
};

const doorPath = (event: EventPage, date: Meeting) => `/organize/door/${date.id}?event=${event.id}`;

function DateRow({ event, date }: { event: EventPage; date: Meeting }) {
  const when = `${longDate(date.day)}, ${timeRange(date)}`;
  const note = date.cancelled
    ? "Cancelled"
    : date.ended
      ? "Ended"
      : date.started
        ? "In progress"
        : null;
  return (
    <li className="py-4">
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0">
          <span className="block font-semibold">{longDate(date.day)}</span>
          <span className="sr-only">, </span>
          <span className="block text-sm">
            {timeRange(date)}
            {note && <span className="text-muted-foreground"> · {note}</span>}
          </span>
        </p>
        {!date.cancelled && event.approved && !event.hidden && (
          <Link
            href={doorPath(event, date)}
            className={buttonVariants({ variant: "outline", size: "lg" })}
            aria-label={`Door for ${when}`}
          >
            Door
          </Link>
        )}
      </div>
      {!date.cancelled && event.status !== "cancelled" && (
        <details className="mt-3">
          <summary className="-my-2 disclosure py-2 text-sm">
            Move or cancel<span className="sr-only"> {when}</span>
          </summary>
          <div className="mt-4 flex flex-col gap-4">
            <ActionForm
              action={moveDateAction.bind(null, event.id, date.id)}
              submit="Move"
              label={`Move ${when}`}
              variant="outline"
              row
            >
              <DateFields date={date} />
            </ActionForm>
            <ActionForm
              action={cancelDateAction.bind(null, event.id, date.id)}
              submit="Cancel this date"
              label={`Cancel ${when}`}
              confirm={`Cancel ${when}? This cannot be undone.`}
              variant="destructive"
            />
          </div>
        </details>
      )}
    </li>
  );
}

// Spots are counted here: for one date, or for all of a course's dates together.
function Spots({ event, offering }: { event: EventPage; offering: Offering }) {
  const { id, capacity, confirmed, waitlisted } = offering;
  return (
    <div className="pb-4">
      <p className="text-sm">
        {confirmed} confirmed, {waitlisted} waitlisted,{" "}
        {capacity === null ? "no limit" : `${capacity} spots`}
      </p>
      {event.status !== "cancelled" && offering.meetings.some((date) => !date.cancelled) && (
        <details className="mt-3">
          <summary className="-my-2 disclosure py-2 text-sm">Change spots</summary>
          <div className="mt-4">
            <ActionForm
              action={setCapacityAction.bind(null, event.id, id)}
              submit="Save spots"
              variant="outline"
              row
            >
              <div className="max-w-40">
                <Field>
                  <Label htmlFor={`capacity-${id}`}>Spots</Label>
                  <Input
                    id={`capacity-${id}`}
                    name="capacity"
                    type="number"
                    min={1}
                    max={10_000}
                    defaultValue={capacity ?? ""}
                    placeholder="No limit"
                  />
                </Field>
              </div>
            </ActionForm>
          </div>
        </details>
      )}
    </div>
  );
}

// One event as its organizer manages it. `id` is the event id from the URL, and `members` are the
// accounts on the team.
export function ManageEventView({
  id,
  event,
  members,
}: {
  id: string;
  event: EventPage;
  members: { userId: string; email: string | null }[];
}) {
  const dates = event.offerings.flatMap((offering) => offering.meetings);
  const place = [event.venue, event.address, event.city, event.borough].filter(Boolean).join(", ");
  const live = event.status === "published" && event.approved && !event.hidden;
  const next = live ? currentOrNextMeeting(dates) : undefined;

  return (
    <>
      <Link href="/organize" className="-my-2 inline-block py-2 text-sm link">
        Events you organize
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="type-title">{event.title}</h1>
        {inReview(event) ? (
          <Badge>In review</Badge>
        ) : (
          <Badge variant={STATUS_VARIANT[event.status]}>{STATUS_LABEL[event.status]}</Badge>
        )}
      </div>
      <p className="mt-3 text-muted-foreground">
        {event.activity} · {SIGN_UP[event.booking]}
      </p>
      <p className="text-muted-foreground">{place}</p>
      {event.hidden && (
        <p className="mt-3 max-w-prose font-semibold">
          Santa&rsquo;s Knights has taken this event offline. Sign-ups are closed and tickets show
          as cancelled. Email contact@santasknights.org to talk about it.
        </p>
      )}
      {!event.hidden && !event.approved && event.status !== "cancelled" && (
        <p className="mt-3 max-w-prose font-semibold">
          {event.status === "draft"
            ? "Santa’s Knights checks every new host before their first event goes public. Send this one when it is ready."
            : "Santa’s Knights is checking your details. This event goes public as soon as you are approved, and you can keep editing it."}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        {next && (
          <Link href={doorPath(event, next)} className={buttonVariants()}>
            Door · {shortDate(next.day)}, {startLabel(next.startTime, null)}
          </Link>
        )}
        {event.status === "draft" && (
          <ActionForm
            action={publishAction.bind(null, id)}
            submit={event.approved ? "Publish" : "Send for review"}
          />
        )}
        {event.status !== "cancelled" && (
          <Link
            href={`/organize/events/${id}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            Edit details
          </Link>
        )}
        {event.status !== "draft" && event.approved && !event.hidden && (
          <Link href={`/e/${event.slug}`} className="inline-block py-2 link">
            Public page
          </Link>
        )}
      </div>

      <section className="mt-10 sm:mt-12">
        <h2 className="border-t-2 border-ink pt-4 type-heading">Dates</h2>
        <div className="divide-y divide-rule">
          {event.offerings.map((offering) => (
            <div key={offering.id}>
              <ul className="divide-y divide-rule">
                {offering.meetings.map((date) => (
                  // A moved date gets fresh fields.
                  <DateRow
                    key={`${date.id} ${date.day} ${date.startTime} ${date.endTime}`}
                    event={event}
                    date={date}
                  />
                ))}
              </ul>
              <Spots event={event} offering={offering} />
            </div>
          ))}
        </div>
        {event.booking !== "one_time" && event.status !== "cancelled" && (
          <div className="mt-4 border-t border-rule pt-4">
            <h3 className="mb-3 type-subhead">Add dates</h3>
            {/* Saved dates leave the list. */}
            <ActionForm
              key={dates.length}
              action={addDatesAction.bind(null, id)}
              submit="Save new dates"
              variant="outline"
            >
              <DateListFields />
            </ActionForm>
          </div>
        )}
      </section>

      <section className="mt-10 sm:mt-12">
        <h2 className="border-t-2 border-ink pt-4 type-heading">Team</h2>
        <ul className="mt-2 divide-y divide-rule border-b border-rule">
          {members.map((member) => (
            <li key={member.userId} className="py-3 text-sm break-words">
              {member.email ?? "Account without an email"}
            </li>
          ))}
        </ul>
        {/* Email addresses are not verified yet, so anyone could register a teammate's address
            first and be handed this roster. Adding people waits for verification. */}
        <p className="mt-4 text-sm text-muted-foreground">
          Adding teammates opens once email addresses are verified.
        </p>
      </section>

      {event.status !== "cancelled" && (
        <section className="mt-10 sm:mt-12">
          <h2 className="border-t-2 border-ink pt-4 type-heading">Cancel event</h2>
          <p className="mt-3 mb-4 text-sm text-muted-foreground">
            Cancels every RSVP and cannot be undone.
          </p>
          <ActionForm
            action={cancelEventAction.bind(null, id)}
            submit="Cancel event"
            confirm={`Cancel ${event.title} and every RSVP? This cannot be undone.`}
            variant="destructive"
          />
        </section>
      )}
    </>
  );
}
