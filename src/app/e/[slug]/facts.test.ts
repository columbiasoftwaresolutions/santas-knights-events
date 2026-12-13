import { describe, expect, it } from "vitest";

import type { Meeting, Offering } from "@/lib/events/schema";

import { bookingDate, dateStatus, eventDates, leadDate, shareDescription } from "./facts";

const meeting = (day: string, over: Partial<Meeting> = {}): Meeting => ({
  id: day,
  day,
  startTime: "18:30",
  endTime: "19:30",
  cancelled: false,
  started: false,
  ended: false,
  ...over,
});

const offering = (meetings: Meeting[], over: Partial<Offering> = {}): Offering => ({
  id: meetings[0]?.id ?? "none",
  capacity: 20,
  confirmed: 5,
  waitlisted: 0,
  open: true,
  meetings,
  ...over,
});

const leadDay = (offerings: Offering[]) => leadDate(eventDates({ offerings }))?.meeting.day;

describe("the date an event page leads with", () => {
  it("is the first date still to come, past the ones that began or were cancelled", () => {
    const offerings = [
      offering([meeting("2026-12-23")]),
      offering([meeting("2026-12-02", { started: true })]),
      offering([meeting("2026-12-09", { cancelled: true })]),
      offering([meeting("2026-12-16")]),
    ];
    expect(leadDay(offerings)).toBe("2026-12-16");
  });

  it("keeps the chosen time through sign-in even with two classes the same day", () => {
    const morning = meeting("2026-12-16", { id: "morning", startTime: "09:00", endTime: "10:00" });
    const evening = meeting("2026-12-16", { id: "evening" });
    const dates = eventDates({
      offerings: [offering([morning]), offering([evening], { id: "later" })],
    });
    const choice = bookingDate(dates, evening.id);
    expect(choice.lead?.meeting.startTime).toBe("18:30");
    expect(choice.selectedId).toBe("later");
  });

  it("never preselects a replacement when a linked date disappears or is cancelled", () => {
    const cancelled = meeting("2026-12-16", { cancelled: true });
    const dates = eventDates({
      offerings: [offering([cancelled]), offering([meeting("2026-12-23")])],
    });
    expect(bookingDate(dates, cancelled.id).selectedId).toBeUndefined();
    expect(bookingDate(dates, "missing").selectedId).toBeUndefined();
  });

  it("is the last date when none is still to come", () => {
    const offerings = [
      offering([
        meeting("2026-12-02", { started: true }),
        meeting("2026-12-09", { started: true }),
      ]),
    ];
    expect(leadDay(offerings)).toBe("2026-12-09");
  });
});

describe("what a date says about itself", () => {
  const [open] = eventDates({ offerings: [offering([meeting("2026-12-16")])] });

  it("offers spots only while someone can still go", () => {
    const [begun] = eventDates({
      offerings: [offering([meeting("2026-12-02", { started: true })])],
    });
    expect(dateStatus(open!, false).live).toBe(true);
    expect(dateStatus(begun!, false).live).toBe(false);
  });

  it("is cancelled when the whole event is, whatever the date itself says", () => {
    expect(dateStatus(open!, true)).toMatchObject({ live: false, cancelled: true });
  });
});

describe("the line a shared link shows", () => {
  const event = {
    activity: "Running",
    organizer: "Crown Heights Run Crew",
    venue: "Grand Army Plaza",
    borough: "Brooklyn",
    city: "New York",
    status: "published" as const,
    offerings: [offering([meeting("2026-12-16")])],
  };

  it("names the host, the place and the next date in plain spaces", () => {
    const line = shareDescription(event);
    expect(line).toContain("Crown Heights Run Crew");
    expect(line).toContain("Grand Army Plaza");
    expect(line).toContain("December 16");
    expect(line).not.toContain(" ");
  });

  it("previews the linked class time without substituting a different session", () => {
    const series = { ...event, offerings: [...event.offerings, offering([meeting("2026-12-19")])] };
    expect(shareDescription(series, "2026-12-19")).toContain("December 19");
    expect(shareDescription(series, "gone")).not.toContain("December 16");
  });

  it("says a cancelled event is cancelled and gives no date to turn up for", () => {
    const line = shareDescription({ ...event, status: "cancelled" });
    expect(line).toMatch(/cancelled/i);
    expect(line).not.toContain("December 16");
  });
});
