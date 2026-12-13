import { describe, expect, it } from "vitest";

import { registeredCalendar } from "./calendar";
import type { Meeting, Ticket } from "./schema";

const meeting = (day: string, over: Partial<Meeting> = {}): Meeting => ({
  id: day,
  day,
  startTime: "18:00",
  endTime: "19:00",
  cancelled: false,
  started: false,
  ended: false,
  ...over,
});

const ticket = (meetings: Meeting[], over: Partial<Ticket> = {}): Ticket => ({
  registrationId: "r1",
  code: "c1",
  attendeeName: "Sam",
  status: "confirmed",
  waitlistPosition: null,
  event: {
    slug: "open-mat",
    title: "Open mat",
    venue: "Gym",
    address: null,
    organizer: "Club",
    timezone: "America/New_York",
    status: "published",
    hidden: false,
  },
  meetings,
  canCancel: true,
  ...over,
});

const daysOn = (months: ReturnType<typeof registeredCalendar>) => Object.keys(months[0]!.entries);

describe("calendar of registered events", () => {
  it("shows each live date of a sign-up", () => {
    const months = registeredCalendar(
      [ticket([meeting("2026-12-10"), meeting("2026-12-17")])],
      "2026-12-09",
    );
    expect(daysOn(months).toSorted()).toEqual(["2026-12-10", "2026-12-17"]);
  });

  it("leaves off cancelled sign-ups, cancelled events and dates that are cancelled or on hold", () => {
    const months = registeredCalendar(
      [
        ticket([meeting("2026-12-10")], { status: "cancelled" }),
        ticket([meeting("2026-12-11")], {
          event: { ...ticket([]).event, status: "cancelled" },
        }),
        ticket([meeting("2026-12-12", { cancelled: true })]),
        ticket([meeting("2026-12-13")], { event: { ...ticket([]).event, hidden: true } }),
      ],
      "2026-12-09",
    );
    expect(daysOn(months)).toEqual([]);
  });

  it("starts at this month and runs to the last month with a date", () => {
    const months = registeredCalendar([ticket([meeting("2027-02-03")])], "2026-12-09");
    expect(months.map((m) => m.key)).toEqual(["2026-12", "2027-01", "2027-02"]);
  });

  it("shows this month even with nothing signed up", () => {
    expect(registeredCalendar([], "2026-12-09").map((m) => m.key)).toEqual(["2026-12"]);
  });

  it("lays each day under its weekday, weeks starting on Sunday", () => {
    const [december] = registeredCalendar([], "2026-12-09");
    // December 1, 2026 is a Tuesday.
    expect(december!.weeks[0]!.indexOf("2026-12-01")).toBe(2);
    expect(december!.weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(december!.weeks.every((week) => week.length === 7)).toBe(true);
  });

  it("marks a waitlisted date", () => {
    const months = registeredCalendar(
      [ticket([meeting("2026-12-10")], { status: "waitlisted", waitlistPosition: 2 })],
      "2026-12-09",
    );
    expect(months[0]!.entries["2026-12-10"]![0]!.waitlisted).toBe(true);
  });

  it("marks a date once for a family, confirmed when any of them has a spot", () => {
    const months = registeredCalendar(
      [
        ticket([meeting("2026-12-10")], {
          registrationId: "r1",
          status: "waitlisted",
          waitlistPosition: 1,
        }),
        ticket([meeting("2026-12-10")], { registrationId: "r2", attendeeName: "Alex" }),
      ],
      "2026-12-09",
    );
    const marks = months[0]!.entries["2026-12-10"]!;
    expect(marks).toHaveLength(1);
    expect(marks[0]!.waitlisted).toBe(false);
  });
});
