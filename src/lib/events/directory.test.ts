import { expect, it } from "vitest";

import type { ExternalEvent } from "@/server/external-feed";

import { buildDirectory } from "./directory";
import type { EventCardData } from "./schema";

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
  discipline: null,
  neighborhood: null,
  eligibility: null,
  registrationNotes: null,
  registrationRequired: false,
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
it("merges both sources and counts each facet independently of its selection", () => {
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

it("includes boxing and tai chi under martial arts while keeping narrower choices", () => {
  const boxing = { ...native, activity: "Boxing", title: "Open gym" };
  const classes: ExternalEvent[] = [
    {
      ...external,
      activity: "Martial arts",
      discipline: "Judo",
      title: "Open mat",
      neighborhood: "Harlem",
    },
    {
      ...external,
      key: "tai",
      activity: "Tai chi",
      title: "Morning practice",
      day: null,
      startTime: null,
      endTime: null,
      scheduleText: null,
    },
    external,
  ];
  const find = (activity: string, q?: string) => buildDirectory([boxing], classes, { activity, q });
  const group = find("Martial arts");
  expect(group.dated).toHaveLength(2);
  expect(group.ongoing).toHaveLength(1);
  expect(group.counts.activity["Martial arts"]).toBe(3);
  expect(group.counts.borough.Bronx).toBe(3);
  expect(find("Boxing").dated.map((event) => event.activity)).toEqual(["Boxing"]);
  expect(find("Martial arts", "judo").dated).toHaveLength(1);
  expect(find("Martial arts", "Harlem").dated).toHaveLength(1);
});

it("filters by local start time without guessing when undated programs meet", () => {
  const programs: ExternalEvent[] = [
    { ...external, key: "lunch", startTime: "12:00", endTime: "13:00" },
    { ...external, key: "after", startTime: "17:00", endTime: "18:00" },
    { ...external, key: "later", day: "2026-11-13", startTime: "18:00", endTime: "19:00" },
    { ...external, key: "unknown", day: null, startTime: null, endTime: null, scheduleText: null },
  ];
  const result = buildDirectory([native], programs, { time: "Evening", day: native.day });
  expect(result.dated.map((event) => event.startTime)).toEqual(["17:00"]);
  expect(result.week).toHaveLength(2);
  expect(result.ongoing).toHaveLength(0);
  expect(result.counts.time).toEqual({ Morning: 1, Afternoon: 1, Evening: 1 });
  expect(result.counts.borough.Bronx).toBe(1);
});
