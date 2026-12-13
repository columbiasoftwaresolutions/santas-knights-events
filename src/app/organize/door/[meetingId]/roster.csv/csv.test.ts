import { expect, it } from "vitest";

import { toCsv } from "./csv";

it.each(["=1+1", "+1", "-1", "@SUM(A1)"])("does not let a spreadsheet run %s", (value) => {
  expect(toCsv([[value]])).toBe(`"'${value}"\r\n`);
});

it("keeps commas, quotes and line breaks inside their cell", () => {
  expect(toCsv([['Ann "Al", Lee', "a\nb"]])).toBe('"Ann ""Al"", Lee","a\nb"\r\n');
});
