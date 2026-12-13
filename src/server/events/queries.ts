import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import type { Fragment } from "effect/sql/Statement";

import type { Booking, EventPage, EventStatus, Ticket } from "@/lib/events/schema";

import type { Account } from "../auth";
import { Forbidden, Invalid, NotFound } from "./errors";

export const decode = <S extends Schema.Constraint>(schema: S, value: unknown) =>
  Schema.decodeUnknownEffect(schema)(value).pipe(
    Effect.mapError((error) => new Invalid({ message: error.message })),
  );

const Uuid = Schema.String.check(Schema.isUUID());
export const id = (value: string) =>
  Schema.decodeUnknownEffect(Uuid)(value).pipe(Effect.mapError(() => new NotFound()));

type EventLock = {
  id: string;
  status: EventStatus;
  timezone: string;
  booking: Booking;
  member: boolean;
  hidden: boolean;
};

export const eventLocks = Effect.fn("eventLocks")(function* (
  actor: Account,
  where: Fragment,
  exclusive: boolean,
) {
  const sql = yield* SqlClient;
  return yield* sql<EventLock>`
    select e.id, e.status, e.timezone, e.booking, ${takenDown(sql)} as hidden, exists (
      select 1 from app.organization_members m where m.org_id = e.org_id and m.user_id = ${actor.id}
    ) as member
    from app.events e join app.organizations org on org.id = e.org_id where ${where}
    order by e.id ${exclusive ? sql`for update of e` : sql`for share of e`}
  `;
});

export const managedEventLock = Effect.fn("managedEventLock")(function* (
  actor: Account,
  where: Fragment,
  exclusive = true,
) {
  const [event] = yield* eventLocks(actor, where, exclusive);
  if (!event) return yield* new NotFound();
  if (!event.member) return yield* new Forbidden();
  return event;
});

export const offeringLocks = Effect.fn("offeringLocks")(function* (where: Fragment) {
  const sql = yield* SqlClient;
  return yield* sql<{ id: string; capacity: number | null }>`
    select o.id, o.capacity from app.offerings o where ${where} order by o.id for update
  `;
});

// What staff have taken offline: the event itself, or everything of its host.
export const takenDown = (sql: SqlClient) => sql`
  (e.hidden_at is not null or org.hidden_at is not null)
`;

// Each offering has its own deadline. A course shares one offering across its dates.
export const signupOpen = (sql: SqlClient) => sql`
  (e.status = 'published' and not ${takenDown(sql)}
    and coalesce(first_live.starts_at > statement_timestamp(), false))
`;

export const firstLiveDate = (sql: SqlClient) => sql`
  cross join lateral (
    select min(m.starts_at) as starts_at from app.meetings m
    where m.offering_id = o.id and m.cancelled_at is null
  ) first_live
`;

export const counts = (sql: SqlClient) => sql`
  cross join lateral (
    select count(*) filter (where r.status = 'confirmed')::int as confirmed,
      count(*) filter (where r.status = 'waitlisted')::int as waitlisted
    from app.registrations r where r.offering_id = o.id and r.status <> 'cancelled'
  ) totals
`;

export const offeringState = Effect.fn("offeringState")(function* (offeringId: string) {
  const sql = yield* SqlClient;
  const [state] = yield* sql<{
    open: boolean;
    confirmed: number;
    waitlisted: number;
    future: boolean;
    live: boolean;
  }>`
    select ${signupOpen(sql)} as open, totals.*,
      coalesce(first_live.starts_at > statement_timestamp(), false) as future,
      first_live.starts_at is not null as live
    from app.offerings o join app.events e on e.id = o.event_id
    join app.organizations org on org.id = e.org_id
    ${firstLiveDate(sql)} ${counts(sql)} where o.id = ${offeringId}
  `;
  return state!;
});

export const promote = Effect.fn("promote")(function* (offeringId: string) {
  const sql = yield* SqlClient;
  yield* sql`
    update app.registrations set status = 'confirmed'
    where id in (
      select r.id from app.registrations r
      join app.offerings o on o.id = r.offering_id
      join app.events e on e.id = o.event_id
      join app.organizations org on org.id = e.org_id
      ${firstLiveDate(sql)}
      where r.offering_id = ${offeringId} and r.status = 'waitlisted' and ${signupOpen(sql)}
      order by r.seq
      limit (
        select case when o.capacity is not null then greatest(o.capacity - totals.confirmed, 0) end
        from app.offerings o ${counts(sql)} where o.id = ${offeringId}
      )
    )
  `;
});

export const cancelActive = Effect.fn("cancelActive")(function* (where: Fragment) {
  const sql = yield* SqlClient;
  yield* sql`
    update app.registrations set status = 'cancelled', cancelled_at = statement_timestamp()
    where status <> 'cancelled' and (${where})
  `;
});

// The caller must authorize the organizer or moderator and hold the event lock in this transaction.
export const cancelLockedEvent = Effect.fn("cancelLockedEvent")(function* (eventId: string) {
  const sql = yield* SqlClient;
  yield* offeringLocks(sql`o.event_id = ${eventId}`);
  yield* sql`update app.events set status = 'cancelled' where id = ${eventId}`;
  yield* cancelActive(
    sql`offering_id in (select id from app.offerings where event_id = ${eventId})`,
  );
});

export const meetingFields = (sql: SqlClient) => sql`
  to_char(m.starts_at at time zone e.timezone, 'YYYY-MM-DD') as day,
  to_char(m.starts_at at time zone e.timezone, 'HH24:MI') as "startTime",
  to_char(m.ends_at at time zone e.timezone, 'HH24:MI') as "endTime"
`;

export const meetings = (sql: SqlClient) => sql`
  coalesce((
    select json_agg(date order by starts_at, date->>'id') from (
      select m.starts_at, json_build_object('id', m.id, 'day', local.day, 'startTime', local."startTime",
        'endTime', local."endTime", 'cancelled', m.cancelled_at is not null,
        'started', m.starts_at <= statement_timestamp(), 'ended', m.ends_at <= statement_timestamp()) as date
      from app.meetings m cross join lateral (select ${meetingFields(sql)}) local
      where m.offering_id = o.id
    ) dates
  ), '[]'::json)
`;

export const eventPage = Effect.fn("eventPage")(function* (where: Fragment) {
  const sql = yield* SqlClient;
  const [page] = yield* sql<EventPage>`
    select e.id, e.slug, e.title, e.description, e.activity, e.booking,
      e.venue, e.address, e.city, e.borough, e.latitude, e.longitude, e.timezone,
      e.ages, e.what_to_bring as "whatToBring", e.status,
      ${takenDown(sql)} as hidden,
      org.name as organizer, org.id as "organizationId",
      coalesce((
        select json_agg(json_build_object('id', o.id, 'capacity', o.capacity,
          'confirmed', totals.confirmed, 'waitlisted', totals.waitlisted,
          'open', ${signupOpen(sql)}, 'meetings', ${meetings(sql)})
          order by first_live.starts_at, o.id)
        from app.offerings o ${counts(sql)} ${firstLiveDate(sql)} where o.event_id = e.id
      ), '[]'::json) as offerings
    from app.events e join app.organizations org on org.id = e.org_id where ${where}
  `;
  if (!page) return yield* new NotFound();
  return page;
});

export const tickets = Effect.fn("tickets")(function* (where: Fragment) {
  const sql = yield* SqlClient;
  const rows = yield* sql<Ticket>`
    select r.id as "registrationId", r.ticket_code as code, r.attendee_name as "attendeeName",
      r.status, case when r.status = 'waitlisted' then (
        select count(*)::int from app.registrations prior
        where prior.offering_id = r.offering_id and prior.status = 'waitlisted' and prior.seq <= r.seq
      ) end as "waitlistPosition",
      json_build_object('slug', e.slug, 'title', e.title, 'venue', e.venue, 'address', e.address,
        'organizer', org.name, 'timezone', e.timezone,
        'status', e.status, 'hidden', ${takenDown(sql)}) as event,
      ${meetings(sql)} as meetings,
      (r.status <> 'cancelled' and coalesce(first_live.starts_at > statement_timestamp(), false)) as "canCancel"
    from app.registrations r join app.offerings o on o.id = r.offering_id
    join app.events e on e.id = o.event_id join app.organizations org on org.id = e.org_id
    ${firstLiveDate(sql)}
    where ${where} order by r.seq
  `;
  return [...rows];
});
