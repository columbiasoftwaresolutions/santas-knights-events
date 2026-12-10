"use client";

import dynamic from "next/dynamic";

import type { MapData } from "@/lib/events/map";

// The map needs the browser (WebGL), so it loads after the page. `ssr: false` is only
// allowed in a Client Component, which is why this wrapper exists.
const Canvas = dynamic(() => import("./event-map-canvas"), {
  ssr: false,
  loading: () => (
    <div className="map-frame w-full border border-rule bg-muted" aria-hidden="true" />
  ),
});

export function EventMap(props: { data: MapData; boroughHrefs: Record<string, string> }) {
  return <Canvas {...props} />;
}
