import { describe, expect, it } from "vitest";

import { buildMapData } from "./map";
import { makeListing } from "./test-support";

const harlem = { latitude: 40.8116, longitude: -73.9465 };

describe("what the map shows", () => {
  it("pins a listing once, however many sessions it has", () => {
    const data = buildMapData([
      makeListing({ id: "a", ...harlem }),
      makeListing({ id: "a", ...harlem }),
    ]);
    expect(data.pins).toHaveLength(1);
    expect(data.pins[0]!.listings).toHaveLength(1);
    expect(data.placed).toBe(1);
  });

  it("points a pin at the listing's first card", () => {
    const first = makeListing({ id: "a", ...harlem });
    const data = buildMapData([first, makeListing({ id: "a", ...harlem })]);
    expect(data.pins[0]!.listings[0]!.anchor).toContain(first.sessionId);
  });

  it("puts listings at the same spot on one pin, so none is hidden", () => {
    const data = buildMapData([
      makeListing({ id: "a", ...harlem }),
      makeListing({ id: "b", ...harlem }),
    ]);
    expect(data.pins).toHaveLength(1);
    expect(data.pins[0]!.listings.map((l) => l.id).toSorted()).toEqual(["a", "b"]);
  });

  it("never pins a listing without coordinates, and counts it under its borough", () => {
    const data = buildMapData([
      makeListing({ id: "a", borough: "Bronx" }),
      makeListing({ id: "b", borough: "Bronx" }),
      makeListing({ id: "c", borough: "Queens" }),
    ]);
    expect(data.pins).toEqual([]);
    expect(data.unplaced).toBe(3);
    expect(data.unplacedByBorough).toEqual([
      { borough: "Queens", count: 1 },
      { borough: "Bronx", count: 2 },
    ]);
  });

  it("does not pin coordinates that fall outside New York City", () => {
    const data = buildMapData([makeListing({ id: "a", latitude: 34.05, longitude: -118.24 })]);
    expect(data.pins).toEqual([]);
    expect(data.unplaced).toBe(1);
  });

  it("still counts an unplaced listing that has no borough", () => {
    const data = buildMapData([makeListing({ id: "a", borough: null })]);
    expect(data.unplaced).toBe(1);
    expect(data.unplacedByBorough).toEqual([]);
  });
});
