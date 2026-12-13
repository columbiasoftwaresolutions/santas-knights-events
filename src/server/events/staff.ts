import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import { StaffNote, type ReviewedHost } from "@/lib/events/schema";

import type { Account } from "../auth";
import { Forbidden, NotFound } from "./errors";
import { decode, id } from "./queries";

export const isStaff = Effect.fn("isStaff")(function* (actor: Account) {
  const sql = yield* SqlClient;
  const rows = yield* sql`select 1 from app.staff where user_id = ${actor.id}`;
  return rows.length > 0;
});

const requireStaff = Effect.fn("requireStaff")(function* (actor: Account) {
  if (!(yield* isStaff(actor))) return yield* new Forbidden();
  return undefined;
});

// Every host with its people and events. Hosts waiting for a decision come first, oldest first.
export const hostsToReview = Effect.fn("hostsToReview")(function* (actor: Account) {
  const sql = yield* SqlClient;
  yield* requireStaff(actor);
  const hosts = yield* sql<ReviewedHost>`
    select org.id, org.name,
      case when org.hidden_at is not null then 'suspended'
        when org.approved_at is null then 'waiting' else 'approved' end as state,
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
    order by (org.approved_at is null and org.hidden_at is null) desc,
      (org.hidden_at is not null), org.created_at, org.id
  `;
  return [...hosts];
});

// Approving also lifts a suspension. Suspending takes every event of the host offline.
export const reviewHost = Effect.fn("reviewHost")(function* (
  actor: Account,
  orgId: string,
  decision: "approved" | "suspended",
  note: string,
) {
  const sql = yield* SqlClient;
  yield* id(orgId);
  yield* requireStaff(actor);
  const reason = yield* decode(StaffNote, note);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const changed = yield* decision === "approved"
        ? sql`
      update app.organizations set hidden_at = null, approved_at = coalesce(approved_at, statement_timestamp())
      where id = ${orgId} returning id
    `
        : sql`update app.organizations set hidden_at = statement_timestamp() where id = ${orgId} returning id`;
      if (changed.length === 0) return yield* new NotFound();
      yield* sql`
      insert into app.staff_decisions (org_id, staff_id, decision, note)
      values (${orgId}, ${actor.id}, ${decision}, ${reason || null})
    `;
      return undefined;
    }),
  );
});

export const setEventHidden = Effect.fn("setEventHidden")(function* (
  actor: Account,
  eventId: string,
  hidden: boolean,
) {
  const sql = yield* SqlClient;
  yield* id(eventId);
  yield* requireStaff(actor);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const [event] = yield* sql<{ org_id: string }>`
      update app.events set hidden_at = case when ${hidden} then statement_timestamp() end
      where id = ${eventId} returning org_id
    `;
      if (!event) return yield* new NotFound();
      yield* sql`
      insert into app.staff_decisions (org_id, event_id, staff_id, decision)
      values (${event.org_id}, ${eventId}, ${actor.id}, ${hidden ? "hidden" : "restored"})
    `;
      return undefined;
    }),
  );
});
