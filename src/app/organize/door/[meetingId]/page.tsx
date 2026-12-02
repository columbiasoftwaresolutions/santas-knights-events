import { Effect } from "effect";
import type { Metadata } from "next";
import Link from "next/link";

import { addWalkInAction, checkInAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { longDate, timeRange } from "@/components/organize/format";
import { Frame } from "@/components/organize/frame";
import { Roster } from "@/components/organize/roster";
import { buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { roster } from "@/server/events/door";
import { manageEvent } from "@/server/events/manage";

export const metadata: Metadata = { title: "Door" };

export default function DoorPage(props: PageProps<"/organize/door/[meetingId]">) {
  return (
    <Frame>
      <Door {...props} />
    </Frame>
  );
}

async function Door({ params, searchParams }: PageProps<"/organize/door/[meetingId]">) {
  const { meetingId } = await params;
  const { event: eventId } = await searchParams;
  const path = `/organize/door/${meetingId}`;
  const returnTo = typeof eventId === "string" ? `${path}?event=${eventId}` : path;
  const account = await requireAccount(returnTo);
  // The roster checks membership. The link from the event names it, for the heading only.
  const { entries, event } = await load(
    Effect.gen(function* () {
      const list = yield* roster(account, meetingId);
      const found = typeof eventId === "string" ? yield* manageEvent(account, eventId) : undefined;
      return { entries: list, event: found };
    }),
  );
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
          className="text-sm font-semibold text-primary underline underline-offset-4"
        >
          {event.title}
        </Link>
      )}
      <h1 className="display mt-3 text-4xl sm:text-5xl">Door</h1>
      {date && (
        <p className="mt-3 font-heading text-lg font-bold">
          {longDate(date.day)}, {timeRange(date)}
        </p>
      )}
      {date?.cancelled && <p className="mt-1 font-semibold">This date is cancelled.</p>}
      <p className="mt-2 text-muted-foreground">
        {present} of {confirmed.length} checked in, {entries.length - confirmed.length} waitlisted
        {offering?.capacity ? `, capacity ${offering.capacity}` : ""}
      </p>
      <div className="mt-4">
        <a href={`${path}/roster.csv`} className={buttonVariants({ variant: "outline" })}>
          Download CSV
        </a>
      </div>

      <section className="mt-8">
        <h2 className="border-b-2 border-ink pb-2 font-heading text-2xl font-bold">
          Add a walk-in
        </h2>
        <div className="mt-4">
          <ActionForm action={addWalkInAction.bind(null, meetingId)} submit="Add and check in" row>
            <div>
              <Field>
                <Label htmlFor="walk-in-name">Name</Label>
                <Input id="walk-in-name" name="name" required maxLength={80} autoComplete="off" />
              </Field>
            </div>
          </ActionForm>
        </div>
      </section>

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
    </>
  );
}
