import { longDay } from "@/lib/dates";
import { timeRange as displayTimeRange } from "@/lib/events/display";
import type { EventStatus, MeetingInput } from "@/lib/events/schema";

export const STATUS_LABEL: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
};

// "Monday, June 1, 2026". Courses can run into the next year, so the year is shown.
export const longDate = (day: string) => `${longDay(day)}, ${day.slice(0, 4)}`;

// The same unbreakable "6:30 pm to 7:30 pm" the public pages print.
export const timeRange = ({ startTime, endTime }: Pick<MeetingInput, "startTime" | "endTime">) =>
  displayTimeRange(startTime, endTime);

// How many people a date or course holds: "1 spot", "12 spots".
export const spots = (capacity: number) => (capacity === 1 ? "1 spot" : `${capacity} spots`);

// Draft is quiet, published is green, cancelled is red.
export const STATUS_VARIANT = {
  draft: "default",
  published: "success",
  cancelled: "destructive",
} as const satisfies Record<EventStatus, "default" | "success" | "destructive">;
