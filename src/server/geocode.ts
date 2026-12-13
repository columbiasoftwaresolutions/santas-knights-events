import "server-only";
import { Schema } from "effect";

import type { EventDetails } from "@/lib/events/schema";

const Matches = Schema.Struct({
  result: Schema.Struct({
    addressMatches: Schema.Array(
      Schema.Struct({ coordinates: Schema.Struct({ x: Schema.Number, y: Schema.Number }) }),
    ),
  }),
});

type Place = Pick<EventDetails, "address" | "city" | "borough">;

// The point of a public venue address from the US Census geocoder. Best effort: an event without
// one still works, so any failure is null. Nothing but the address is sent.
export async function geocode({ address, city, borough }: Place) {
  if (!address) return null;
  const parts = [address, city || borough, borough && "NY"].filter(Boolean);
  const query = new URLSearchParams({
    address: parts.join(", "),
    benchmark: "Public_AR_Current",
    format: "json",
  });
  try {
    const response = await fetch(
      `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?${query.toString()}`,
      { signal: AbortSignal.timeout(3000) },
    );
    const { result } = Schema.decodeUnknownSync(Matches)(await response.json());
    const point = result.addressMatches[0]?.coordinates;
    return point ? { latitude: point.y, longitude: point.x } : null;
  } catch {
    return null;
  }
}
