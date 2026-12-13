import type { ExternalEvent } from "@/server/external-feed";

import type { EventCardData, Filters } from "./schema";

export type DirectoryEvent =
  | (EventCardData & { source: "native"; key: string })
  | (ExternalEvent & { source: "external" });

type DatedEvent = Extract<DirectoryEvent, { day: string }>;
type OngoingEvent = Extract<DirectoryEvent, { day: null }>;

// Boxing and tai chi have their own filters as well as belonging to martial arts.
function activitiesFor(activity: string) {
  return activity === "Boxing" || activity === "Tai chi" ? [activity, "Martial arts"] : [activity];
}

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
    const activities = activitiesFor(event.activity);
    const details = event.source === "external" ? [event.discipline, event.neighborhood] : [];
    if (
      query &&
      ![title, organizer, ...activities, venue, event.borough, city, ...details]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    )
      continue;

    const matchesBorough = !filters.borough || event.borough === filters.borough;
    const matchesActivity = !filters.activity || activities.includes(filters.activity);
    const matchesDay = !filters.day || event.day === null || event.day === filters.day;
    if (matchesBorough && matchesActivity) {
      if (event.day === null) ongoing.push(event);
      else week.push(event);
    }
    if (matchesDay && matchesActivity && event.borough) {
      borough.set(event.borough, (borough.get(event.borough) ?? 0) + 1);
    }
    if (matchesDay && matchesBorough) {
      for (const name of activities) activity.set(name, (activity.get(name) ?? 0) + 1);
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
