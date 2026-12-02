import { expect, it } from "vitest";

import { weekly } from "./weekly";

it("keeps the weekday and local time across both changes of clocks", () => {
  const at = (day: string) => ({ day, startTime: "09:00", endTime: "10:00" });
  // New York changes its clocks on 2026-03-08 and 2026-11-01.
  expect(weekly(at("2026-03-01"), 3)).toEqual(["2026-03-01", "2026-03-08", "2026-03-15"].map(at));
  expect(weekly(at("2026-10-25"), 3)).toEqual(["2026-10-25", "2026-11-01", "2026-11-08"].map(at));
});
