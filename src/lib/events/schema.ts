import { Schema } from "effect";

import { BOROUGHS, ClockTime, IsoDate } from "@/lib/listings/schema";

// What organizers type and what the pages show. Database rows are turned into these in
// src/server/events and nowhere else.

export const ACTIVITIES = [
  "Yoga",
  "Running",
  "Walking and hiking",
  "Strength and conditioning",
  "Dance",
  "Martial arts",
  "Boxing",
  "Tai chi",
  "Pilates",
  "Cycling",
  "Swimming",
  "Team sports",
  "Other",
] as const;
export const Activity = Schema.Literals(ACTIVITIES);
export type Activity = typeof Activity.Type;

export const BOOKINGS = ["one_time", "each_date", "course"] as const;
export const Booking = Schema.Literals(BOOKINGS);
export type Booking = typeof Booking.Type;

const trimmed = (max: number) =>
  Schema.Trim.check(
    Schema.makeFilter(
      (s: string) => (s.length >= 1 && s.length <= max) || `Use 1 to ${max} characters`,
    ),
  );
const optionalText = (max: number) =>
  Schema.NullOr(
    Schema.Trim.check(
      Schema.makeFilter((s: string) => s.length <= max || `Use at most ${max} characters`),
    ),
  );

export const PersonName = trimmed(80);
export const OrganizationName = trimmed(80);
// Why staff decided something. Only staff see it.
export const StaffNote = Schema.Trim.check(
  Schema.makeFilter((s: string) => s.length <= 500 || "Use at most 500 characters"),
);
// null means unlimited.
export const Capacity = Schema.NullOr(
  Schema.Int.check(Schema.makeFilter((n: number) => (n >= 1 && n <= 10_000) || "Use 1 to 10,000")),
);

export const MAX_DATES = 60;

// A date as the organizer sees it, in the event's own timezone.
export const MeetingInput = Schema.Struct({
  day: IsoDate,
  startTime: ClockTime,
  endTime: ClockTime,
}).check(Schema.makeFilter((m) => m.endTime > m.startTime || "The end must be after the start"));
export type MeetingInput = typeof MeetingInput.Type;

export const EventDetails = Schema.Struct({
  title: trimmed(120),
  description: Schema.Trim.check(
    Schema.makeFilter((s: string) => s.length <= 5000 || "Use at most 5,000 characters"),
  ),
  activity: Activity,
  venue: trimmed(160),
  address: optionalText(200),
  city: optionalText(80),
  borough: Schema.NullOr(Schema.Literals(BOROUGHS)),
  ages: optionalText(80),
  whatToBring: optionalText(300),
});
export type EventDetails = typeof EventDetails.Type;

export const NewEvent = Schema.Struct({
  details: EventDetails,
  booking: Booking,
  capacity: Capacity,
  meetings: Schema.NonEmptyArray(MeetingInput).check(
    Schema.makeFilter((m) => m.length <= MAX_DATES || `Use at most ${MAX_DATES} dates`),
  ),
}).check(
  Schema.makeFilter(
    (e) => e.booking !== "one_time" || e.meetings.length === 1 || "A one-time event has one date",
  ),
);
export type NewEvent = typeof NewEvent.Type;

// --- What the pages read -----------------------------------------------------

export type EventStatus = "draft" | "published" | "cancelled";
export type RegistrationStatus = "confirmed" | "waitlisted" | "cancelled";

export interface Meeting {
  id: string;
  // Local to the event's timezone.
  day: string;
  startTime: string;
  endTime: string;
  cancelled: boolean;
  // Already begun, by the database clock.
  started: boolean;
  ended: boolean;
}

export interface Offering {
  id: string;
  capacity: number | null;
  confirmed: number;
  waitlisted: number;
  // Sign-up is open: published, not hidden, and the first date still to come has not begun.
  open: boolean;
  meetings: Meeting[];
}

export interface EventPage {
  id: string;
  slug: string;
  title: string;
  description: string;
  activity: string;
  booking: Booking;
  venue: string;
  address: string | null;
  city: string | null;
  borough: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  ages: string | null;
  whatToBring: string | null;
  status: EventStatus;
  // Staff took the event or its host offline.
  hidden: boolean;
  // Staff have approved the host. Nothing is public before that.
  approved: boolean;
  organizer: string;
  organizationId: string;
  offerings: Offering[];
}

// One date on the home page. A course appears on each of its dates.
export interface EventCardData {
  eventId: string;
  slug: string;
  meetingId: string;
  title: string;
  organizer: string;
  activity: string;
  booking: Booking;
  venue: string;
  borough: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  ages: string | null;
  day: string;
  startTime: string;
  endTime: string;
  capacity: number | null;
  confirmed: number;
  open: boolean;
}

export interface Ticket {
  registrationId: string;
  code: string;
  attendeeName: string;
  status: RegistrationStatus;
  // 1 is next. Null unless waitlisted.
  waitlistPosition: number | null;
  event: Pick<
    EventPage,
    "slug" | "title" | "venue" | "address" | "organizer" | "timezone" | "status"
  >;
  meetings: Meeting[];
  // Cancelling is allowed until the first date begins.
  canCancel: boolean;
}

export interface RosterEntry {
  registrationId: string;
  code: string;
  name: string;
  email: string | null;
  status: "confirmed" | "waitlisted";
  walkIn: boolean;
  checkedIn: boolean;
}

export interface OrganizerEvent {
  id: string;
  slug: string;
  title: string;
  status: EventStatus;
  approved: boolean;
  organizer: string;
  nextDay: string | null;
  confirmed: number;
  waitlisted: number;
}

// A host as staff see it.
export interface ReviewedHost {
  id: string;
  name: string;
  state: "waiting" | "approved" | "suspended";
  since: string;
  // The reason given with the latest decision.
  note: string | null;
  emails: string[];
  events: {
    id: string;
    slug: string;
    title: string;
    activity: string;
    description: string;
    ages: string | null;
    place: string;
    status: EventStatus;
    hidden: boolean;
    nextDay: string | null;
  }[];
}

export const TIMES = ["Morning", "Afternoon", "Evening"] as const;
export type TimeOfDay = (typeof TIMES)[number];

export interface Filters {
  time?: TimeOfDay | undefined;
  q?: string | undefined;
  borough?: string | undefined;
  activity?: string | undefined;
  day?: string | undefined;
}
