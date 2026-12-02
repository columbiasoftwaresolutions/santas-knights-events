import { expect, it } from "vitest";

import type { ExternalEvent } from "@/server/external-feed";

import { buildDirectory } from "./directory";
import type { EventCardData } from "./schema";

it("merges both sources and counts each facet independently of its selection", () => {
  const native: EventCardData = {
    eventId: "native",
    meetingId: "meeting",
    slug: "yoga",
    title: "Morning Yoga",
    organizer: "Fitness Club",
    booking: "one_time",
    activity: "Yoga",
    venue: "Rec Center",
    borough: "Bronx",
    city: "New York",
    ages: null,
    latitude: null,
    longitude: null,
    day: "2026-11-12",
    startTime: "09:00",
    endTime: "10:00",
    capacity: 6,
    confirmed: 5,
    open: true,
  };
  const external: Extract<ExternalEvent, { day: string }> = {
    ...native,
    key: "external",
    borough: "Bronx",
    city: "New York City",
    title: "Community Yoga",
    activity: "Yoga",
    startTime: "08:00",
    url: "https://example.org",
    registrationUrl: null,
    quote: "This class is free",
    quoteUrl: "https://example.org/free",
  };
  const programs: ExternalEvent[] = [
    external,
    { ...external, key: "brooklyn", borough: "Brooklyn" },
    { ...external, key: "running", title: "Yoga Club Run", activity: "Running" },
    { ...external, key: "tomorrow", day: "2026-11-13" },
    { ...external, key: "ongoing", day: null, startTime: null, endTime: null, scheduleText: null },
    { ...external, key: "no-match", title: "Pilates", activity: "Pilates" },
  ];

  const { dated, ongoing, week, counts } = buildDirectory([native], programs, {
    q: "yoga",
    day: native.day,
    borough: "Bronx",
    activity: "Yoga",
  });

  expect(dated.map((event) => event.title)).toEqual(["Community Yoga", "Morning Yoga"]);
  expect(ongoing).toHaveLength(1);
  expect(week.some((event) => event.day === "2026-11-13")).toBe(true);
  expect(counts.borough).toEqual({ Bronx: 3, Brooklyn: 1 });
  expect(counts.activity).toEqual({ Yoga: 3, Running: 1 });
});
