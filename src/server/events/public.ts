import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import type { EventCardData } from "@/lib/events/schema";

import { counts, eventPage, firstLiveDate, meetingFields, signupOpen } from "./queries";

export const upcoming = Effect.fn("upcoming")(function* () {
  const sql = yield* SqlClient;
  const dates = yield* sql<EventCardData>`
    select e.id as "eventId", e.slug, m.id as "meetingId", e.title, org.name as organizer,
      e.activity, e.booking, e.venue, e.borough, e.city, e.latitude, e.longitude, e.ages,
      ${meetingFields(sql)}, o.capacity, totals.confirmed, ${signupOpen(sql)} as open
    from app.meetings m join app.offerings o on o.id = m.offering_id
    join app.events e on e.id = o.event_id join app.organizations org on org.id = e.org_id
    ${firstLiveDate(sql)} ${counts(sql)}
    cross join lateral (select (statement_timestamp() at time zone 'America/New_York')::date as today) local
    where e.status = 'published' and e.hidden_at is null and org.hidden_at is null and m.cancelled_at is null
      and m.starts_at >= local.today::timestamp at time zone 'America/New_York'
      and m.starts_at < (local.today + 7)::timestamp at time zone 'America/New_York'
    order by m.starts_at, m.id
  `;
  return [...dates];
});

export const eventBySlug = Effect.fn("eventBySlug")(function* (slug: string) {
  const sql = yield* SqlClient;
  return yield* eventPage(sql`
    e.slug = ${slug} and e.status in ('published', 'cancelled') and e.hidden_at is null and org.hidden_at is null
  `);
});
