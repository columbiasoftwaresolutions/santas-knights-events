import type { ExternalEvent } from "@/server/external-feed";

import type { EventCardData, Filters } from "./schema";

export type DirectoryEvent =
  | (EventCardData & { source: "native"; key: string })
  | (ExternalEvent & { source: "external" });

type DatedEvent = Extract<DirectoryEvent, { day: string }>;
type OngoingEvent = Extract<DirectoryEvent, { day: null }>;

export function buildDirectory(
  native: readonly EventCardData[],
  external: readonly ExternalEvent[],
  filters: Filters,
) {
  const all: DirectoryEvent[] = [
    ...native.map((event) => ({ ...event, source: "native" as const, key: event.meetingId })),
    ...external.map((event) => ({ ...event, source: "external" as const })),
  ];

  const query = filters.q?.toLowerCase();
  const borough = new Map<string, number>();
  const activity = new Map<string, number>();
  const week: DatedEvent[] = [];
  const ongoing: OngoingEvent[] = [];

  for (const event of all) {
    const { title, organizer, venue, city } = event;
    if (
      query &&
      ![title, organizer, event.activity, venue, event.borough, city]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    )
      continue;

    const matchesBorough = !filters.borough || event.borough === filters.borough;
    const matchesActivity = !filters.activity || event.activity === filters.activity;
    const matchesDay = !filters.day || event.day === null || event.day === filters.day;
    if (matchesBorough && matchesActivity) {
      if (event.day === null) ongoing.push(event);
      else week.push(event);
    }
    if (matchesDay && matchesActivity && event.borough) {
      borough.set(event.borough, (borough.get(event.borough) ?? 0) + 1);
    }
    if (matchesDay && matchesBorough) {
      activity.set(event.activity, (activity.get(event.activity) ?? 0) + 1);
    }
  }

  week.sort((a, b) => `${a.day}${a.startTime}`.localeCompare(`${b.day}${b.startTime}`));
  return {
    dated: week.filter((event) => !filters.day || event.day === filters.day),
    week,
    ongoing,
    counts: { borough: Object.fromEntries(borough), activity: Object.fromEntries(activity) },
  };
}
