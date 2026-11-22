import { BOROUGHS, type Borough, type CostStatus, type Listing } from "./schema";

// What the map shows, worked out from the same listings as the page. Only real
// coordinates become pins. A listing without them is counted under its borough
// instead, so it is never placed somewhere it might not be.

// Roughly the five boroughs. A coordinate outside this box is a data error, not a place to pin.
export const NYC_BOUNDS = { west: -74.26, south: 40.49, east: -73.69, north: 40.92 } as const;

export function inNyc(latitude: number, longitude: number): boolean {
  return (
    latitude >= NYC_BOUNDS.south &&
    latitude <= NYC_BOUNDS.north &&
    longitude >= NYC_BOUNDS.west &&
    longitude <= NYC_BOUNDS.east
  );
}

// Plain data on purpose: this crosses from the server page into the client map.
export interface MapPinListing {
  id: string;
  // The id of the first card for this listing, so a pin can point at it.
  anchor: string;
  title: string;
  costStatus: CostStatus;
}

export interface MapPin {
  key: string;
  latitude: number;
  longitude: number;
  listings: MapPinListing[];
}

export interface MapData {
  pins: MapPin[];
  // Listings on the map, and listings that could not be placed.
  placed: number;
  unplaced: number;
  unplacedByBorough: { borough: Borough; count: number }[];
}

export const cardAnchor = (sessionId: string) => `s-${sessionId}`;

export function buildMapData(listings: ReadonlyArray<Listing>): MapData {
  // A listing appears once per session. Its first session is the soonest, so that card is the anchor.
  const byListing = new Map<string, Listing>();
  for (const l of listings) if (!byListing.has(l.id)) byListing.set(l.id, l);

  const pins = new Map<string, MapPin>();
  const boroughCounts = new Map<Borough, number>();
  let unplaced = 0;

  for (const l of byListing.values()) {
    const { latitude, longitude } = l;
    if (latitude !== null && longitude !== null && inNyc(latitude, longitude)) {
      // Listings at the same venue share one pin, or the top one would hide the rest.
      const key = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
      const pin = pins.get(key) ?? { key, latitude, longitude, listings: [] };
      pin.listings.push({
        id: l.id,
        anchor: cardAnchor(l.sessionId),
        title: l.title,
        costStatus: l.costStatus,
      });
      pins.set(key, pin);
    } else {
      unplaced += 1;
      if (l.borough) boroughCounts.set(l.borough, (boroughCounts.get(l.borough) ?? 0) + 1);
    }
  }

  return {
    pins: [...pins.values()],
    placed: byListing.size - unplaced,
    unplaced,
    unplacedByBorough: BOROUGHS.flatMap((borough) => {
      const count = boroughCounts.get(borough) ?? 0;
      return count > 0 ? [{ borough, count }] : [];
    }),
  };
}
