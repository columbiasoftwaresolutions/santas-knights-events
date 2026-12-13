import { longDay } from "@/lib/dates";
import { availability, timeRange } from "@/lib/events/display";
import type { EventPage, Meeting, Offering } from "@/lib/events/schema";

// The facts the event page leads with, worked out from the event. Pure, so they are tested
// without a page.

export interface EventDate {
  meeting: Meeting;
  // What the date is booked through: it holds the spots.
  offering: Offering;
}

// Every date of an event, earliest first.
export function eventDates(event: Pick<EventPage, "offerings">): EventDate[] {
  return event.offerings
    .flatMap((offering) => offering.meetings.map((meeting) => ({ meeting, offering })))
    .toSorted((a, b) =>
      `${a.meeting.day} ${a.meeting.startTime}`.localeCompare(
        `${b.meeting.day} ${b.meeting.startTime}`,
      ),
    );
}

const toCome = ({ meeting }: EventDate) => !meeting.cancelled && !meeting.started;

// The date a visitor is deciding about: the first one still to come. An event with none left
// shows its last date.
export function leadDate(dates: EventDate[]): EventDate | undefined {
  return dates.find(toCome) ?? dates.at(-1);
}

// Keep the exact session the visitor opened, even when it has since closed. Never
// silently select a different date for a stale link.
export function bookingDate(dates: EventDate[], meetingId?: string) {
  const chosen = dates.find(({ meeting }) => meeting.id === meetingId);
  return {
    lead: chosen ?? leadDate(dates),
    missing: Boolean(meetingId && !chosen),
    selectedId: chosen && toCome(chosen) && chosen.offering.open ? chosen.offering.id : undefined,
  };
}

// What one date says about itself. `live` is false for a date nobody can go to any more.
export function dateStatus(
  { meeting, offering }: EventDate,
  eventCancelled: boolean,
): { text: string; live: boolean; cancelled: boolean } {
  if (eventCancelled || meeting.cancelled)
    return { text: "Cancelled", live: false, cancelled: true };
  if (meeting.ended) return { text: "Ended", live: false, cancelled: false };
  if (meeting.started) return { text: "In progress", live: false, cancelled: false };
  return { text: availability(offering), live: true, cancelled: false };
}

// The line a link preview shows under the title: what, who, when and where, from the event's own
// fields. Plain spaces in place of the time's no-break ones, because it is read outside the page.
export function shareDescription(
  event: Pick<
    EventPage,
    "activity" | "organizer" | "venue" | "borough" | "city" | "status" | "offerings"
  >,
  meetingId?: string,
): string {
  const activity = event.activity === "Other" ? "event" : event.activity.toLowerCase();
  const where = [event.venue, event.borough ?? event.city].filter(Boolean).join(", ");
  if (event.status === "cancelled") {
    return `Cancelled: ${activity} with ${event.organizer} · ${where}`;
  }
  const dates = eventDates(event);
  const next = meetingId
    ? dates.find((date) => date.meeting.id === meetingId && toCome(date))
    : dates.find(toCome);
  return [
    `Free ${activity} with ${event.organizer}`,
    next && `${longDay(next.meeting.day)}, ${timeRange(next.meeting.startTime, null)}`,
    where,
  ]
    .filter(Boolean)
    .join(" · ")
    .replaceAll("\u00a0", " ");
}
