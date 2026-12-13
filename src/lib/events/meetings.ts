import type { Meeting } from "./schema";

// The roster shortcut and the scanner must agree, even with two classes on the same day.
// The database clock determines when a meeting ends, just as it determines when RSVP closes.
export function currentOrNextMeeting(dates: readonly Meeting[]) {
  return dates
    .filter((date) => !date.cancelled && !date.ended)
    .toSorted((a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime))
    .at(0);
}
