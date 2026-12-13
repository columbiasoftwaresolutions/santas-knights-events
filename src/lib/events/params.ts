import { BOROUGHS, isIsoDate } from "@/lib/listings/schema";

import { ACTIVITIES, TIMES, type Filters } from "./schema";

type Params = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

export function parseFilters(params: Params): Filters {
  const borough = first(params.borough);
  const activity = first(params.activity);
  const day = first(params.day);
  return {
    q: first(params.q),
    time: TIMES.find((value) => value === first(params.time)),
    borough: BOROUGHS.find((value) => value === borough),
    activity: ACTIVITIES.find((value) => value === activity),
    day: day && isIsoDate(day) ? day : undefined,
  };
}

export function toggleHref(filters: Filters, key: keyof Filters, value: string): string {
  return hrefFor({ ...filters, [key]: filters[key] === value ? undefined : value });
}

export function hrefFor(filters: Filters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

// Only individually bookable dates have a separate RSVP. A course has one signup for all dates.
export function eventHref(slug: string, meetingId?: string): string {
  return `/e/${slug}${meetingId ? `?meeting=${encodeURIComponent(meetingId)}` : ""}`;
}
