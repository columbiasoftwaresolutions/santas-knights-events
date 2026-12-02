import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import type { EventCardData, Filters } from "@/lib/events/schema";

import { counts, eventPage, firstLiveDate, meetingFields, signupOpen } from "./queries";

export const upcoming = Effect.fn("upcoming")(function* (filters: Filters) {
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
  const query = filters.q?.trim().toLowerCase();
  const borough = new Map<string, number>();
  const activity = new Map<string, number>();
  const forWeek: EventCardData[] = [];
  const cards: EventCardData[] = [];
  for (const card of dates) {
    if (
      query &&
      ![card.title, card.organizer, card.activity, card.venue, card.borough, card.city]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    )
      continue;
    const matchesBorough = !filters.borough || card.borough === filters.borough;
    const matchesActivity = !filters.activity || card.activity === filters.activity;
    const matchesDay = !filters.day || card.day === filters.day;
    if (matchesBorough && matchesActivity) {
      forWeek.push(card);
      if (matchesDay) cards.push(card);
    }
    if (matchesDay && matchesActivity && card.borough) {
      borough.set(card.borough, (borough.get(card.borough) ?? 0) + 1);
    }
    if (matchesDay && matchesBorough) {
      activity.set(card.activity, (activity.get(card.activity) ?? 0) + 1);
    }
  }
  return {
    cards,
    forWeek,
    counts: { borough: Object.fromEntries(borough), activity: Object.fromEntries(activity) },
  };
});

export const eventBySlug = Effect.fn("eventBySlug")(function* (slug: string) {
  const sql = yield* SqlClient;
  return yield* eventPage(sql`
    e.slug = ${slug} and e.status in ('published', 'cancelled') and e.hidden_at is null and org.hidden_at is null
  `);
});
