import { clock12, longDay } from "@/lib/dates";
import type { EventStatus, MeetingInput } from "@/lib/events/schema";

export const STATUS_LABEL: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
};

// "Monday, June 1, 2026". Courses can run into the next year, so the year is shown.
export const longDate = (day: string) => `${longDay(day)}, ${day.slice(0, 4)}`;

export function timeRange({ startTime, endTime }: Pick<MeetingInput, "startTime" | "endTime">) {
  const start = clock12(startTime);
  const end = clock12(endTime);
  return `${start.clock} ${start.meridiem} to ${end.clock} ${end.meridiem}`;
}

// Draft is quiet, published is green, cancelled is red.
export const STATUS_VARIANT = {
  draft: "default",
  published: "success",
  cancelled: "destructive",
} as const satisfies Record<EventStatus, "default" | "success" | "destructive">;
