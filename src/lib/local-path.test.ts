import { describe, expect, it } from "vitest";

import { localPath } from "./local-path";

describe("localPath", () => {
  it.each(["/", "/tickets", "/organize/events/1?tab=people#list"])("keeps %s", (path) => {
    expect(localPath(path)).toBe(path);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "/x/..//evil.example",
    "//[",
    "tickets",
    "",
    undefined,
    ["/tickets"],
  ])("never leaves the site for %j", (value) => {
    expect(localPath(value)).toBe("/");
  });
});
