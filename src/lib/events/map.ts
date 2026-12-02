import { BOROUGHS, type Borough } from "@/lib/listings/schema";

import type { DirectoryEvent } from "./directory";

// What the map shows, worked out from the same listings as the page. Only real
// coordinates become pins. A listing without them is counted under its borough
// instead, so it is never placed somewhere it might not be.

// Default map viewport.
export const NYC_BOUNDS = { west: -74.26, south: 40.49, east: -73.69, north: 40.92 } as const;

// Plain data on purpose: this crosses from the server page into the client map.
export interface MapPinListing {
  id: string;
  // The id of the first card for this listing, so a pin can point at it.
  anchor: string;
  title: string;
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

export const cardAnchor = (event: DirectoryEvent) => `${event.source}-${event.key}`;
export const mapEventId = (event: DirectoryEvent) =>
  event.source === "native" ? event.eventId : cardAnchor(event);

export function buildMapData(listings: readonly DirectoryEvent[]): MapData {
  // A listing appears once per session. Its first session is the soonest, so that card is the anchor.
  const byListing = new Map<string, DirectoryEvent>();
  for (const event of listings) {
    const id = mapEventId(event);
    if (!byListing.has(id)) byListing.set(id, event);
  }

  const pins = new Map<string, MapPin>();
  const boroughCounts = new Map<Borough, number>();
  let unplaced = 0;

  for (const [id, l] of byListing) {
    const { latitude, longitude } = l;
    if (latitude !== null && longitude !== null) {
      // Listings at the same venue share one pin, or the top one would hide the rest.
      const key = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
      const pin = pins.get(key) ?? { key, latitude, longitude, listings: [] };
      pin.listings.push({
        id,
        anchor: cardAnchor(l),
        title: l.title,
      });
      pins.set(key, pin);
    } else {
      unplaced += 1;
      const borough = BOROUGHS.find((value) => value === l.borough);
      if (borough) boroughCounts.set(borough, (boroughCounts.get(borough) ?? 0) + 1);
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
