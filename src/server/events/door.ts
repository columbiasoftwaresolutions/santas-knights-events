import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import { PersonName, type Meeting, type RosterEntry } from "@/lib/events/schema";

import type { Account } from "../auth";
import { Closed, Forbidden, Invalid, NotFound } from "./errors";
import { decode, id, managedEventLock, meetings, offeringLocks, takenDown } from "./queries";

const entryFields = (sql: SqlClient) => sql`
  r.id as "registrationId", r.ticket_code as code, r.attendee_name as name,
  r.contact_email as email, r.status, r.account_id is null as "walkIn"
`;

// Staff taking an event or its host offline also closes the list of who signed up.
export const roster = Effect.fn("roster")(function* (actor: Account, meetingId: string) {
  const sql = yield* SqlClient;
  yield* id(meetingId);
  const [meeting] = yield* sql<{ offering_id: string; member: boolean }>`
    select m.offering_id, not ${takenDown(sql)} and exists (
      select 1 from app.organization_members member where member.org_id = e.org_id and member.user_id = ${actor.id}
    ) as member
    from app.meetings m join app.offerings o on o.id = m.offering_id join app.events e on e.id = o.event_id
    join app.organizations org on org.id = e.org_id
    where m.id = ${meetingId}
  `;
  if (!meeting) return yield* new NotFound();
  if (!meeting.member) return yield* new Forbidden();
  const entries = yield* sql<RosterEntry>`
    select ${entryFields(sql)}, c.registration_id is not null as "checkedIn"
    from app.registrations r left join app.check_ins c on c.registration_id = r.id and c.meeting_id = ${meetingId}
    where r.offering_id = ${meeting.offering_id} and r.status <> 'cancelled'
    order by r.seq
  `;
  return [...entries];
});

const doorMeeting = Effect.fn("doorMeeting")(function* (actor: Account, meetingId: string) {
  const sql = yield* SqlClient;
  const event = yield* managedEventLock(
    actor,
    sql`e.id = (
    select o.event_id from app.offerings o join app.meetings m on m.offering_id = o.id where m.id = ${meetingId}
  )`,
    false,
  );
  const [meeting] = yield* sql<{ offering_id: string; cancelled: boolean }>`
    select offering_id, cancelled_at is not null as cancelled from app.meetings where id = ${meetingId}
  `;
  if (event.hidden || event.status !== "published" || meeting!.cancelled)
    return yield* new Closed();
  yield* offeringLocks(sql`o.id = ${meeting!.offering_id}`);
  return meeting!.offering_id;
});

const checkIn = Effect.fn("checkIn")(function* (
  registrationId: string,
  meetingId: string,
  offeringId: string,
) {
  const sql = yield* SqlClient;
  yield* sql`
    insert into app.check_ins (registration_id, meeting_id, offering_id)
    values (${registrationId}, ${meetingId}, ${offeringId}) on conflict do nothing
  `;
});

export const setCheckIn = Effect.fn("setCheckIn")(function* (
  actor: Account,
  registrationId: string,
  meetingId: string,
  present: boolean,
) {
  const sql = yield* SqlClient;
  yield* id(meetingId);
  yield* id(registrationId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const offeringId = yield* doorMeeting(actor, meetingId);
      const [registration] = yield* sql`
      select 1 from app.registrations
      where id = ${registrationId} and offering_id = ${offeringId} and status = 'confirmed'
    `;
      if (!registration)
        return yield* new Invalid({ message: "Use a confirmed registration for this date" });
      if (present) yield* checkIn(registrationId, meetingId, offeringId);
      else
        yield* sql`delete from app.check_ins where meeting_id = ${meetingId} and registration_id = ${registrationId}`;
      return undefined;
    }),
  );
});

export const addWalkIn = Effect.fn("addWalkIn")(function* (
  actor: Account,
  meetingId: string,
  name: string,
) {
  const sql = yield* SqlClient;
  yield* id(meetingId);
  return yield* sql.withTransaction(
    Effect.gen(function* () {
      const offeringId = yield* doorMeeting(actor, meetingId);
      const attendeeName = yield* decode(PersonName, name);
      const [registration] = yield* sql<RosterEntry>`
      with added as (
        insert into app.registrations (offering_id, attendee_name, status)
        values (${offeringId}, ${attendeeName}, 'confirmed') returning *
      )
      select ${entryFields(sql)}, true as "checkedIn" from added r
    `;
      yield* checkIn(registration!.registrationId, meetingId, offeringId);
      return registration!;
    }),
  );
});

export const findForCheckIn = Effect.fn("findForCheckIn")(function* (actor: Account, code: string) {
  const sql = yield* SqlClient;
  yield* id(code);
  const [match] = yield* sql<{
    member: boolean;
    entry: RosterEntry | null;
    meetings: Meeting[];
    title: string;
    offeringId: string;
  }>`
    select member.user_id is not null and not ${takenDown(sql)} as member, case when r.status <> 'cancelled' then (
        select row_to_json(entry) from (
          select ${entryFields(sql)}, exists (
            select 1 from app.check_ins c join app.meetings m on m.id = c.meeting_id
            where c.registration_id = r.id and m.cancelled_at is null
          ) as "checkedIn"
        ) entry
      ) end as entry,
      ${meetings(sql)} as meetings, e.title, o.id as "offeringId"
    from app.registrations r join app.offerings o on o.id = r.offering_id
    join app.events e on e.id = o.event_id join app.organizations org on org.id = e.org_id
    left join app.organization_members member on member.org_id = e.org_id and member.user_id = ${actor.id}
    where r.ticket_code = ${code}
  `;
  if (!match) return yield* new NotFound();
  if (!match.member) return yield* new Forbidden();
  if (!match.entry) return yield* new NotFound();
  return {
    entry: match.entry,
    meetings: match.meetings,
    offeringId: match.offeringId,
    title: match.title,
  };
});
