import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import {
  EventDecision,
  ModerationReason,
  type EventStatus,
  type ReviewedHost,
} from "@/lib/events/schema";

import type { Account } from "../auth";
import { Closed, Forbidden, NotFound } from "./errors";
import { cancelLockedEvent, decode, id, takenDown } from "./queries";

export const isStaff = Effect.fn("isStaff")(function* (actor: Account) {
  const sql = yield* SqlClient;
  const rows = yield* sql`select 1 from app.staff where user_id = ${actor.id}`;
  return rows.length > 0;
});

const requireStaff = Effect.fn("requireStaff")(function* (actor: Account) {
  if (!(yield* isStaff(actor))) return yield* new Forbidden();
  return undefined;
});

export const hostsToReview = Effect.fn("hostsToReview")(function* (actor: Account) {
  const sql = yield* SqlClient;
  yield* requireStaff(actor);
  const hosts = yield* sql<ReviewedHost>`
    select org.id, org.name,
      case when org.hidden_at is not null then 'suspended' else 'active' end as state,
      to_char(org.created_at at time zone 'America/New_York', 'YYYY-MM-DD') as since,
      (select d.note from app.staff_decisions d
        where d.org_id = org.id and d.event_id is null order by d.id desc limit 1) as note,
      coalesce((
        select json_agg(u.email order by u.email) from app.organization_members m
        join auth.users u on u.id = m.user_id where m.org_id = org.id and u.email is not null
      ), '[]'::json) as emails,
      coalesce((
        select json_agg(json_build_object('id', e.id, 'slug', e.slug, 'title', e.title,
          'activity', e.activity, 'description', e.description, 'ages', e.ages,
          'place', concat_ws(', ', e.venue, e.address, e.city, e.borough),
          'status', e.status, 'hidden', e.hidden_at is not null,
          'reports', coalesce((
            select json_agg(json_build_object('id', r.id, 'reason', r.reason,
              'day', to_char(r.created_at at time zone 'America/New_York', 'YYYY-MM-DD'))
              order by r.created_at, r.id)
            from app.event_reports r where r.event_id = e.id and r.decision_id is null
          ), '[]'::json),
          'nextDay', to_char(next_date.starts_at at time zone e.timezone, 'YYYY-MM-DD'))
          order by next_date.starts_at, e.created_at desc, e.id)
        from app.events e cross join lateral (
          select min(m.starts_at) as starts_at from app.meetings m
          join app.offerings o on o.id = m.offering_id
          where o.event_id = e.id and m.cancelled_at is null and m.ends_at > statement_timestamp()
        ) next_date
        where e.org_id = org.id
      ), '[]'::json) as events
    from app.organizations org
    order by (org.hidden_at is not null), org.created_at, org.id
  `;
  return [...hosts];
});

export const reviewHost = Effect.fn("reviewHost")(function* (
  actor: Account,
  orgId: string,
  decision: "reinstated" | "suspended",
  note: string,
) {
  const sql = yield* SqlClient;
  yield* id(orgId);
  yield* requireStaff(actor);
  yield* decode(Schema.Literals(["suspended", "reinstated"]), decision);
  const reason = decision === "suspended" ? yield* decode(ModerationReason, note) : null;
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const changed = yield* sql`
        update app.organizations set hidden_at = case when ${decision === "suspended"} then statement_timestamp() end
        where id = ${orgId} returning id
      `;
      if (changed.length === 0) return yield* new NotFound();
      yield* sql`
      insert into app.staff_decisions (org_id, staff_id, decision, note)
      values (${orgId}, ${actor.id}, ${decision}, ${reason})
    `;
      return undefined;
    }),
  );
});

// Reporting is open to any signed-in visitor who can see the event, even without an RSVP.
export const reportEvent = Effect.fn("reportEvent")(function* (
  actor: Account,
  slug: string,
  reason: string,
) {
  const sql = yield* SqlClient;
  const text = yield* decode(ModerationReason, reason);
  return yield* sql.withTransaction(
    Effect.gen(function* () {
      const [event] = yield* sql<{ id: string }>`
        select e.id from app.events e join app.organizations org on org.id = e.org_id
        where e.slug = ${slug} and e.status in ('published', 'cancelled') and not ${takenDown(sql)}
        for share of e, org
      `;
      if (!event) return yield* new NotFound();
      const added = yield* sql`
        insert into app.event_reports (event_id, reporter_id, reason)
        values (${event.id}, ${actor.id}, ${text}) on conflict do nothing returning id
      `;
      return added.length > 0;
    }),
  );
});

export const moderateEvent = Effect.fn("moderateEvent")(function* (
  actor: Account,
  eventId: string,
  decision: EventDecision,
  reportIds: string[],
) {
  const sql = yield* SqlClient;
  yield* requireStaff(actor);
  yield* id(eventId);
  yield* decode(EventDecision, decision);
  const reports = yield* decode(Schema.Array(Schema.String.check(Schema.isUUID())), reportIds);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const [event] = yield* sql<{ org_id: string; status: EventStatus; hidden: boolean }>`
        select org_id, status, hidden_at is not null as hidden from app.events
        where id = ${eventId} and status <> 'draft' for update
      `;
      if (!event) return yield* new NotFound();

      if (decision === "cancelled") {
        if (event.status !== "published") return yield* new Closed();
        yield* cancelLockedEvent(eventId);
      } else if (decision === "hidden" || decision === "restored") {
        const hide = decision === "hidden";
        if (hide === event.hidden) return yield* new Closed();
        yield* sql`
          update app.events set hidden_at = case when ${hide} then statement_timestamp() end
          where id = ${eventId}
        `;
      }

      const [record] = yield* sql<{ id: string }>`
        insert into app.staff_decisions (org_id, event_id, staff_id, decision)
        values (${event.org_id}, ${eventId}, ${actor.id}, ${decision}) returning id
      `;
      // A moderator may have left the tab open. Keep reports that arrived since then in the queue.
      const resolved = yield* sql`
        update app.event_reports set decision_id = ${record!.id}
        where event_id = ${eventId} and decision_id is null and id = any(${reports}::uuid[])
        returning id
      `;
      if (decision === "dismissed" && !resolved.length) return yield* new Closed();
      return undefined;
    }),
  );
});
