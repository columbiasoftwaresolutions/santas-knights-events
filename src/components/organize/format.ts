import { longDay } from "@/lib/dates";
import { timeRange as displayTimeRange } from "@/lib/events/display";
import type { EventStatus, MeetingInput } from "@/lib/events/schema";

export const STATUS_LABEL: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
};

// Published, but staff have not approved the host yet, so nobody else can see it.
export const inReview = (event: { status: EventStatus; approved: boolean }) =>
  event.status === "published" && !event.approved;

// "Monday, June 1, 2026". Courses can run into the next year, so the year is shown.
export const longDate = (day: string) => `${longDay(day)}, ${day.slice(0, 4)}`;

// The same unbreakable "6:30 pm to 7:30 pm" the public pages print.
export const timeRange = ({ startTime, endTime }: Pick<MeetingInput, "startTime" | "endTime">) =>
  displayTimeRange(startTime, endTime);

// Draft is quiet, published is green, cancelled is red.
export const STATUS_VARIANT = {
  draft: "default",
  published: "success",
  cancelled: "destructive",
} as const satisfies Record<EventStatus, "default" | "success" | "destructive">;
