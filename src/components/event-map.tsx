"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import type { MapData } from "@/lib/events/map";

function MapPlaceholder() {
  return (
    <div className="grid map-frame w-full place-items-center border border-rule bg-muted text-sm text-muted-foreground">
      Loading map…
    </div>
  );
}

const Canvas = dynamic(() => import("./event-map-canvas"), {
  ssr: false,
  loading: MapPlaceholder,
});

// On phones the map follows the entire timetable. Avoid downloading WebGL and tiles
// until someone scrolls close or follows the Map link.
export function EventMap(props: { data: MapData; boroughHrefs: Record<string, string> }) {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!frame.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={frame}>{visible ? <Canvas {...props} /> : <MapPlaceholder />}</div>;
}
