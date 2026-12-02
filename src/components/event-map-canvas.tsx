"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap, Marker, NavigationControl, Popup, setWorkerUrl } from "maplibre-gl";
import { useEffect, useRef } from "react";

import { NYC_BOUNDS, type MapData } from "@/lib/listings/map";
import type { Borough } from "@/lib/listings/schema";

// MapLibre 6 no longer inlines its worker. The bundler turns this into a same-origin asset URL.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

// Free, keyless tiles from OpenFreeMap (OpenStreetMap data). Attribution is shown by the map.
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

// Where a borough's count sits. These are label positions, not listing locations.
const BOROUGH_LABEL: Record<Borough, [longitude: number, latitude: number]> = {
  Manhattan: [-73.9712, 40.7831],
  Brooklyn: [-73.9442, 40.6582],
  Queens: [-73.7949, 40.7282],
  Bronx: [-73.8648, 40.8448],
  "Staten Island": [-74.1502, 40.5795],
};

export default function EventMapCanvas({
  data,
  boroughHrefs,
}: {
  data: MapData;
  boroughHrefs: Record<string, string>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const failureRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    // Swap the map for a plain message. The list on the page still has everything.
    const fail = () => {
      container.hidden = true;
      if (failureRef.current) failureRef.current.hidden = false;
    };

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: STYLE_URL,
        bounds: [
          [NYC_BOUNDS.west, NYC_BOUNDS.south],
          [NYC_BOUNDS.east, NYC_BOUNDS.north],
        ],
        fitBoundsOptions: { padding: 8 },
        // Scrolling the page must not zoom the map by accident.
        cooperativeGestures: true,
      });
    } catch {
      // No WebGL: the constructor throws.
      fail();
      return undefined;
    }
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    let loaded = false;
    map.once("load", () => {
      loaded = true;
    });
    map.on("error", () => {
      if (!loaded) fail();
    });

    const markers: Marker[] = [];
    const pinByListing = new Map<string, HTMLElement>();

    for (const pin of data.pins) {
      const many = pin.listings.length > 1;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "map-pin";
      button.dataset.many = String(many);
      if (many) button.textContent = String(pin.listings.length);
      button.setAttribute(
        "aria-label",
        many ? `${pin.listings.length} listings at this location` : pin.listings[0]!.title,
      );
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!many) {
          window.location.hash = pin.listings[0]!.anchor;
          return;
        }
        // Titles come from outside sources, so they are set as text, never as HTML.
        const list = document.createElement("ul");
        list.className = "map-popup-list";
        for (const l of pin.listings) {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.href = `#${l.anchor}`;
          link.textContent = l.title;
          item.append(link);
          list.append(item);
        }
        new Popup({ offset: 14 })
          .setLngLat([pin.longitude, pin.latitude])
          .setDOMContent(list)
          .addTo(map);
      });
      for (const l of pin.listings) pinByListing.set(l.id, button);
      markers.push(
        new Marker({ element: button }).setLngLat([pin.longitude, pin.latitude]).addTo(map),
      );
    }

    for (const { borough, count } of data.unplacedByBorough) {
      const link = document.createElement("a");
      link.href = boroughHrefs[borough] ?? "/";
      link.className = "map-badge";
      link.textContent = `+${count}`;
      const label = `${count} in ${borough} without an exact location. Show ${borough} listings.`;
      link.title = label;
      link.setAttribute("aria-label", label);
      markers.push(new Marker({ element: link }).setLngLat(BOROUGH_LABEL[borough]).addTo(map));
    }

    // Pointing at a card lights up its pin.
    const highlight = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      const id = target?.closest("[data-listing]")?.getAttribute("data-listing");
      const active = id ? pinByListing.get(id) : undefined;
      for (const element of new Set(pinByListing.values())) {
        element.dataset.active = String(element === active);
      }
    };
    document.addEventListener("pointerover", highlight);
    document.addEventListener("focusin", highlight);

    return () => {
      document.removeEventListener("pointerover", highlight);
      document.removeEventListener("focusin", highlight);
      for (const marker of markers) marker.remove();
      map.remove();
    };
  }, [data, boroughHrefs]);

  return (
    <>
      <div ref={containerRef} className="h-72 w-full border border-rule map-warm" />
      <p
        ref={failureRef}
        hidden
        className="border border-dashed border-input p-3 text-sm text-muted-foreground"
      >
        The map could not load here. Every listing is still in the list.
      </p>
    </>
  );
}
