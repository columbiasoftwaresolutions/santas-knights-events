import { expect, it } from "vitest";

import { currentOrNextMeeting } from "./meetings";

it("keeps the door on a class in progress and advances past finished or cancelled classes", () => {
  const morning = {
    day: "2026-12-17",
    startTime: "09:00",
    endTime: "10:00",
    id: "morning",
    started: true,
    ended: false,
    cancelled: false,
  };
  const evening = {
    ...morning,
    id: "evening",
    startTime: "17:00",
    endTime: "18:00",
    started: false,
  };
  const cancelled = { ...morning, id: "off", cancelled: true };
  expect(currentOrNextMeeting([evening, morning])?.id).toBe(morning.id);
  const finished = { ...morning, ended: true };
  expect(currentOrNextMeeting([cancelled, finished, evening])?.id).toBe(evening.id);
  expect(currentOrNextMeeting([finished, cancelled])).toBeUndefined();
});
