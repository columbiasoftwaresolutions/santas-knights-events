import { Effect } from "effect";
import type { Metadata } from "next";
import Link from "next/link";

import {
  addDatesAction,
  addMemberAction,
  cancelDateAction,
  cancelEventAction,
  moveDateAction,
  publishAction,
  setCapacityAction,
} from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { DateFields, DateListFields } from "@/components/organize/date-fields";
import { longDate, STATUS_LABEL, timeRange } from "@/components/organize/format";
import { Frame } from "@/components/organize/frame";
import { buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EventPage, Meeting, Offering } from "@/lib/events/schema";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { manageEvent } from "@/server/events/manage";
import { listMembers } from "@/server/events/organizers";

export const metadata: Metadata = { title: "Manage event" };

const link = "font-semibold text-primary underline underline-offset-4";

const SIGN_UP = {
  one_time: "One time",
  each_date: "Repeats, people choose dates",
  course: "Course, one sign-up covers every date",
};

function DateRow({ event, date }: { event: EventPage; date: Meeting }) {
  const when = `${longDate(date.day)}, ${timeRange(date)}`;
  const note = date.cancelled ? "Cancelled" : date.started ? "Started" : null;
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p>
          <span className="font-heading font-bold">{longDate(date.day)}</span>, {timeRange(date)}
          {note && <span className="text-sm text-muted-foreground"> · {note}</span>}
        </p>
        {!date.cancelled && (
          <Link
            href={`/organize/door/${date.id}?event=${event.id}`}
            className={`text-sm ${link}`}
            aria-label={`Door for ${when}`}
          >
            Door
          </Link>
        )}
      </div>
      {!date.cancelled && event.status !== "cancelled" && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer font-semibold text-primary">
            Move or cancel<span className="sr-only"> {when}</span>
          </summary>
          <div className="mt-3 flex flex-col gap-4">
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

// Seats are counted here: for one date, or for all of a course's dates together.
function Seats({ event, offering }: { event: EventPage; offering: Offering }) {
  const { id, capacity, confirmed, waitlisted } = offering;
  return (
    <div className="pb-4">
      <p className="text-sm text-muted-foreground">
        {confirmed} confirmed, {waitlisted} waitlisted,{" "}
        {capacity === null ? "no limit" : `capacity ${capacity}`}
      </p>
      {event.status !== "cancelled" && offering.meetings.some((date) => !date.cancelled) && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer font-semibold text-primary">Change capacity</summary>
          <div className="mt-3">
            <ActionForm
              action={setCapacityAction.bind(null, event.id, id)}
              submit="Save capacity"
              variant="outline"
              row
            >
              <div>
                <Field>
                  <Label htmlFor={`capacity-${id}`}>Capacity</Label>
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

export default function ManageEventPage(props: PageProps<"/organize/events/[id]">) {
  return (
    <Frame>
      <ManageEvent {...props} />
    </Frame>
  );
}

async function ManageEvent({ params }: PageProps<"/organize/events/[id]">) {
  const { id } = await params;
  const account = await requireAccount(`/organize/events/${id}`);
  const { event, members } = await load(
    Effect.gen(function* () {
      const found = yield* manageEvent(account, id);
      return { event: found, members: yield* listMembers(account, found.organizationId) };
    }),
  );
  const dateCount = event.offerings.flatMap((offering) => offering.meetings).length;
  const place = [event.venue, event.address, event.city, event.borough].filter(Boolean).join(", ");

  return (
    <>
      <Link href="/organize" className={`text-sm ${link}`}>
        Your events
      </Link>
      <p className="mt-6 text-sm font-semibold text-muted-foreground">
        {STATUS_LABEL[event.status]} · {event.organizer}
      </p>
      <h1 className="display mt-1 text-4xl sm:text-5xl">{event.title}</h1>
      <p className="mt-3 text-muted-foreground">
        {event.activity}. {SIGN_UP[event.booking]}.
      </p>
      <p className="text-muted-foreground">{place}</p>
      {event.hidden && (
        <p className="mt-3 font-semibold">The site has hidden this event from visitors.</p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {event.status === "draft" && (
          <ActionForm action={publishAction.bind(null, id)} submit="Publish" />
        )}
        {event.status !== "cancelled" && (
          <Link
            href={`/organize/events/${id}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            Edit details
          </Link>
        )}
        {event.status !== "draft" && (
          <Link href={`/e/${event.slug}`} className={link}>
            Public page
          </Link>
        )}
      </div>

      <section className="mt-10">
        <h2 className="border-b-2 border-ink pb-2 font-heading text-2xl font-bold">Dates</h2>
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
              <Seats event={event} offering={offering} />
            </div>
          ))}
        </div>
        {event.booking !== "one_time" && event.status !== "cancelled" && (
          <div className="mt-4 border-t border-rule pt-4">
            <h3 className="mb-3 font-heading text-lg font-bold">Add dates</h3>
            {/* Saved dates leave the list. */}
            <ActionForm
              key={dateCount}
              action={addDatesAction.bind(null, id)}
              submit="Save new dates"
              variant="outline"
            >
              <DateListFields />
            </ActionForm>
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="border-b-2 border-ink pb-2 font-heading text-2xl font-bold">Team</h2>
        <ul className="divide-y divide-rule border-b border-rule">
          {members.map((member) => (
            <li key={member.userId} className="py-2 text-sm">
              {member.email ?? "Account without an email"}
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <ActionForm
            action={addMemberAction.bind(null, id, event.organizationId)}
            submit="Add to team"
            variant="outline"
            row
          >
            <div>
              <Field>
                <Label htmlFor="member-email">Email of an account</Label>
                <Input
                  id="member-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="off"
                  aria-describedby="member-help"
                />
              </Field>
            </div>
          </ActionForm>
          <div className="mt-2">
            <FieldDescription id="member-help">
              They can manage every event by {event.organizer}.
            </FieldDescription>
          </div>
        </div>
      </section>

      {event.status !== "cancelled" && (
        <section className="mt-10">
          <h2 className="border-b-2 border-ink pb-2 font-heading text-2xl font-bold">
            Cancel event
          </h2>
          <p className="mt-4 mb-4 text-sm text-muted-foreground">
            Cancels every sign-up and cannot be undone.
          </p>
          <ActionForm
            action={cancelEventAction.bind(null, id)}
            submit="Cancel event"
            confirm={`Cancel ${event.title} and every sign-up? This cannot be undone.`}
            variant="destructive"
          />
        </section>
      )}
    </>
  );
}
