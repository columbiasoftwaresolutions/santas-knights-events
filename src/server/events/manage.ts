import { randomUUID } from "node:crypto";

import { Array as Arr, DateTime, Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import {
  Capacity,
  EventDetails,
  MAX_DATES,
  MeetingInput,
  NewEvent,
  type OrganizerEvent,
} from "@/lib/events/schema";

import type { Account } from "../auth";
import { Closed, Invalid, NotFound } from "./errors";
import { requireMember } from "./organizers";
import {
  cancelActive,
  counts,
  decode,
  eventPage,
  id,
  managedEventLock,
  offeringLocks,
  offeringState,
  promote,
  takenDown,
} from "./queries";

const localInstant = (day: string, time: string, timeZone: string) => {
  const local = `${day}T${time}`;
  const date = DateTime.makeZoned(`${local}:00Z`, { timeZone, adjustForTimeZone: true });
  // During fall-back, choose the earlier occurrence. During spring-forward, reject a shifted time.
  if (Option.isNone(date) || !DateTime.formatIsoOffset(date.value).startsWith(local + ":")) {
    return Effect.fail(
      new Invalid({ message: "That time does not exist in the event's time zone" }),
    );
  }
  return Effect.succeed(DateTime.formatIso(date.value));
};

const times = Effect.fn("meetingTimes")(function* (meeting: MeetingInput, zone: string) {
  return {
    starts_at: yield* localInstant(meeting.day, meeting.startTime, zone),
    ends_at: yield* localInstant(meeting.day, meeting.endTime, zone),
  };
});

const newOffering = Effect.fn("newOffering")(function* (eventId: string, capacity: number | null) {
  const sql = yield* SqlClient;
  const [offering] = yield* sql<{ id: string }>`
    insert into app.offerings (event_id, capacity) values (${eventId}, ${capacity}) returning id
  `;
  return offering!.id;
});

const insertDates = Effect.fn("insertDates")(function* (
  event: { id: string; timezone: string },
  initialOffering: string | undefined,
  capacity: number | null,
  dates: readonly MeetingInput[],
) {
  const sql = yield* SqlClient;
  const periods = yield* Effect.forEach(dates, (date) => times(date, event.timezone));
  if (!Arr.isArrayNonEmpty(periods)) return undefined;
  // One live date per start time across the whole event. Otherwise a repeating event would get a
  // second roster, with its own capacity, for a slot it already has.
  const starts = periods.map((period) => period.starts_at);
  const taken = yield* sql`
    select 1 from app.meetings m join app.offerings o on o.id = m.offering_id
    where o.event_id = ${event.id} and m.cancelled_at is null and m.starts_at in ${sql.in(starts)}
    limit 1
  `;
  if (taken.length > 0 || new Set(starts).size !== starts.length)
    return yield* new Invalid({ message: "This event already has a date at that time" });
  const rows = yield* Effect.forEach(periods, (period) =>
    Effect.gen(function* () {
      return {
        offering_id: initialOffering ?? (yield* newOffering(event.id, capacity)),
        ...period,
      };
    }),
  );
  if (!Arr.isArrayNonEmpty(rows)) return undefined;
  const inserted = yield* sql`
    insert into app.meetings ${sql.insert(rows)} on conflict (offering_id, starts_at) do nothing returning id
  `;
  if (inserted.length !== dates.length)
    return yield* new Invalid({ message: "That offering already has a date at this time" });
  return undefined;
});

const detailsRow = (details: EventDetails) => ({
  title: details.title,
  description: details.description,
  activity: details.activity,
  venue: details.venue,
  address: details.address,
  city: details.city,
  borough: details.borough,
  ages: details.ages,
  what_to_bring: details.whatToBring,
});

export const createEvent = Effect.fn("createEvent")(function* (
  actor: Account,
  orgId: string,
  input: NewEvent,
) {
  const sql = yield* SqlClient;
  yield* id(orgId);
  yield* requireMember(actor, orgId);
  const event = yield* decode(NewEvent, input);
  const slugBase = event.details.title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
  const slug = `${slugBase || "event"}-${randomUUID().slice(0, 12).replace("-", "")}`;
  return yield* sql.withTransaction(
    Effect.gen(function* () {
      const [created] = yield* sql<{ id: string; timezone: string }>`
      insert into app.events ${sql.insert({ ...detailsRow(event.details), slug, booking: event.booking, org_id: orgId })}
      returning id, timezone
    `;
      const offeringId =
        event.booking === "each_date" ? undefined : yield* newOffering(created!.id, event.capacity);
      yield* insertDates(created!, offeringId, event.capacity, event.meetings);
      return { id: created!.id, slug };
    }),
  );
});

export const updateDetails = Effect.fn("updateDetails")(function* (
  actor: Account,
  eventId: string,
  details: EventDetails,
) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const event = yield* managedEventLock(actor, sql`e.id = ${eventId}`);
      if (event.status === "cancelled") return yield* new Closed();
      const valid = yield* decode(EventDetails, details);
      // A new address drops the old map point until a lookup for the new one lands.
      yield* sql`
      update app.events set ${sql.update(detailsRow(valid))},
        latitude = case when (address, city, borough) is not distinct from
          (${valid.address}, ${valid.city}, ${valid.borough}) then latitude end,
        longitude = case when (address, city, borough) is not distinct from
          (${valid.address}, ${valid.city}, ${valid.borough}) then longitude end
      where id = ${eventId}
    `;
      return undefined;
    }),
  );
});

// Stores the point found for `place`, but only while the event is still at that place: a lookup
// that finishes after a newer edit is dropped.
export const setLocation = Effect.fn("setLocation")(function* (
  actor: Account,
  eventId: string,
  place: Pick<EventDetails, "address" | "city" | "borough">,
  point: { latitude: number; longitude: number } | null,
) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  const { latitude, longitude } = point ?? { latitude: null, longitude: null };
  yield* sql.withTransaction(
    Effect.gen(function* () {
      yield* managedEventLock(actor, sql`e.id = ${eventId}`);
      yield* sql`
      update app.events set latitude = ${latitude}, longitude = ${longitude}
      where id = ${eventId}
        and (address, city, borough) is not distinct from (${place.address}, ${place.city}, ${place.borough})
    `;
    }),
  );
});

export const publishEvent = Effect.fn("publishEvent")(function* (actor: Account, eventId: string) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const event = yield* managedEventLock(actor, sql`e.id = ${eventId}`);
      if (event.hidden || event.status === "cancelled") return yield* new Closed();
      if (event.status === "published") return undefined;
      const [future] = yield* sql`
      select 1 from app.meetings m join app.offerings o on o.id = m.offering_id
      where o.event_id = ${eventId} and m.cancelled_at is null and m.starts_at > statement_timestamp()
      limit 1
    `;
      if (!future) return yield* new Invalid({ message: "Add a future date before publishing" });
      yield* sql`update app.events set status = 'published' where id = ${eventId}`;
      return undefined;
    }),
  );
});

export const cancelEvent = Effect.fn("cancelEvent")(function* (actor: Account, eventId: string) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      yield* managedEventLock(actor, sql`e.id = ${eventId}`);
      yield* offeringLocks(sql`o.event_id = ${eventId}`);
      yield* sql`update app.events set status = 'cancelled' where id = ${eventId}`;
      yield* cancelActive(
        sql`offering_id in (select id from app.offerings where event_id = ${eventId})`,
      );
    }),
  );
});

const lockMeeting = Effect.fn("lockMeeting")(function* (actor: Account, meetingId: string) {
  const sql = yield* SqlClient;
  const event = yield* managedEventLock(
    actor,
    sql`e.id = (
    select o.event_id from app.offerings o join app.meetings m on m.offering_id = o.id where m.id = ${meetingId}
  )`,
  );
  const [offering] = yield* offeringLocks(
    sql`o.id = (select offering_id from app.meetings where id = ${meetingId})`,
  );
  return { event, offeringId: offering!.id };
});

export const cancelMeeting = Effect.fn("cancelMeeting")(function* (
  actor: Account,
  meetingId: string,
) {
  const sql = yield* SqlClient;
  yield* id(meetingId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const { event, offeringId } = yield* lockMeeting(actor, meetingId);
      if (event.status === "cancelled") return yield* new Closed();
      yield* sql`
      update app.meetings set cancelled_at = statement_timestamp()
      where id = ${meetingId} and cancelled_at is null
    `;
      const state = yield* offeringState(offeringId);
      if (!state.live) yield* cancelActive(sql`offering_id = ${offeringId}`);
      else if (state.open && state.waitlisted) yield* promote(offeringId);
      return undefined;
    }),
  );
});

export const moveMeeting = Effect.fn("moveMeeting")(function* (
  actor: Account,
  meetingId: string,
  input: MeetingInput,
) {
  const sql = yield* SqlClient;
  yield* id(meetingId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const { event, offeringId } = yield* lockMeeting(actor, meetingId);
      if (event.status === "cancelled") return yield* new Closed();
      const { starts_at, ends_at } = yield* times(
        yield* decode(MeetingInput, input),
        event.timezone,
      );
      // The offering's own dates, cancelled or not, or another live date of the same event.
      const [conflict] = yield* sql`
      select 1 from app.meetings m join app.offerings o on o.id = m.offering_id
      where m.starts_at = ${starts_at} and m.id <> ${meetingId}
        and (m.offering_id = ${offeringId} or (o.event_id = ${event.id} and m.cancelled_at is null))
    `;
      if (conflict)
        return yield* new Invalid({ message: "This event already has a date at that time" });
      const [moved] = yield* sql`
      update app.meetings set starts_at = ${starts_at}, ends_at = ${ends_at}
      where id = ${meetingId} and cancelled_at is null returning id
    `;
      if (!moved) return yield* new Closed();
      yield* promote(offeringId);
      return undefined;
    }),
  );
});

const Dates = Schema.NonEmptyArray(MeetingInput).check(
  Schema.makeFilter((dates) => dates.length <= MAX_DATES),
);

export const addDates = Effect.fn("addDates")(function* (
  actor: Account,
  eventId: string,
  input: readonly MeetingInput[],
) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const event = yield* managedEventLock(actor, sql`e.id = ${eventId}`);
      if (event.status === "cancelled") return yield* new Closed();
      if (event.booking === "one_time")
        return yield* new Invalid({ message: "A one-time event has one date" });
      const dates = yield* decode(Dates, input);
      const [existing] = yield* sql<{ count: number }>`
      select count(*)::int from app.meetings m join app.offerings o on o.id = m.offering_id
      where o.event_id = ${eventId} and m.cancelled_at is null
    `;
      if (existing!.count + dates.length > MAX_DATES)
        return yield* new Invalid({ message: `Use at most ${MAX_DATES} live dates` });
      const offerings = yield* offeringLocks(sql`o.event_id = ${eventId}`);
      // New individual dates inherit capacity from the earliest scheduled date.
      const [reference] = yield* sql<{ capacity: number | null }>`
      select o.capacity from app.offerings o join app.meetings m on m.offering_id = o.id
      where o.event_id = ${eventId} order by m.cancelled_at nulls first, m.starts_at, o.id limit 1
    `;
      yield* insertDates(
        event,
        event.booking === "course" ? offerings[0]!.id : undefined,
        reference?.capacity ?? null,
        dates,
      );
      return undefined;
    }),
  );
});

export const setCapacity = Effect.fn("setCapacity")(function* (
  actor: Account,
  offeringId: string,
  capacity: number | null,
) {
  const sql = yield* SqlClient;
  yield* id(offeringId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const event = yield* managedEventLock(
        actor,
        sql`e.id = (select event_id from app.offerings where id = ${offeringId})`,
      );
      if (event.status === "cancelled") return yield* new Closed();
      const [offering] = yield* offeringLocks(sql`o.id = ${offeringId}`);
      const valid = yield* decode(Capacity, capacity);
      const state = yield* offeringState(offeringId);
      if (
        valid !== null &&
        valid < state.confirmed &&
        (offering!.capacity === null || valid < offering!.capacity)
      ) {
        return yield* new Invalid({
          message: "Capacity cannot be reduced below the confirmed count",
        });
      }
      yield* sql`update app.offerings set capacity = ${valid} where id = ${offeringId}`;
      yield* promote(offeringId);
      return undefined;
    }),
  );
});

export const myEvents = Effect.fn("myEvents")(function* (actor: Account) {
  const sql = yield* SqlClient;
  const events = yield* sql<OrganizerEvent>`
    select e.id, e.slug, e.title, e.status, org.name as organizer, ${takenDown(sql)} as hidden,
      to_char(next_date.starts_at at time zone e.timezone, 'YYYY-MM-DD') as "nextDay",
      seats.confirmed, seats.waitlisted
    from app.events e join app.organizations org on org.id = e.org_id
    join app.organization_members member on member.org_id = e.org_id and member.user_id = ${actor.id}
    cross join lateral (
      select min(m.starts_at) as starts_at from app.meetings m
      join app.offerings o on o.id = m.offering_id
      where o.event_id = e.id and m.cancelled_at is null and m.ends_at > statement_timestamp()
        and e.status <> 'cancelled'
    ) next_date
    cross join lateral (
      select coalesce(sum(totals.confirmed), 0)::int as confirmed, coalesce(sum(totals.waitlisted), 0)::int as waitlisted
      from app.offerings o ${counts(sql)} where o.event_id = e.id
    ) seats
    order by next_date.starts_at, e.created_at desc, e.id
  `;
  return [...events];
});

export const manageEvent = Effect.fn("manageEvent")(function* (actor: Account, eventId: string) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  const [event] = yield* sql<{
    org_id: string;
  }>`select org_id from app.events where id = ${eventId}`;
  if (!event) return yield* new NotFound();
  yield* requireMember(actor, event.org_id);
  return yield* eventPage(sql`e.id = ${eventId}`);
});
