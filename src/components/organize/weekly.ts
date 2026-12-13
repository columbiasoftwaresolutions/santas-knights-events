import { addDays } from "@/lib/dates";
import type { MeetingInput } from "@/lib/events/schema";

// The same local time every week, so a change of clocks does not move it.
export function weekly(first: MeetingInput, weeks: number): MeetingInput[] {
  return Array.from({ length: weeks }, (_, week) => ({
    ...first,
    day: addDays(first.day, week * 7),
  }));
}
