import Link from "next/link";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { EventCard } from "@/components/event-card";
import { EventMap } from "@/components/event-map";
import { FilterColumn, type Facet } from "@/components/filter-column";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WeekStrip } from "@/components/week-strip";
import { addDays, longDay } from "@/lib/dates";
import { activeFilters, filterSummary } from "@/lib/events/active-filters";
import type { buildDirectory } from "@/lib/events/directory";
import type { MapData } from "@/lib/events/map";
import { hrefFor } from "@/lib/events/params";
import type { Filters } from "@/lib/events/schema";
import { BOROUGHS } from "@/lib/listings/schema";

// The dark cover under the site header. It ends in a torn paper edge, like the main site.
export function Cover({ children }: { children?: ReactNode }) {
  return (
    <div className="bg-cover text-cover-foreground">
      <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-8">
        <h1 className="display max-w-3xl text-5xl sm:text-7xl">Free fitness in New York City</h1>
        {children}
      </div>
      <svg
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        className="block h-5 w-full text-background"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0 28V14c120-12 240-12 360-4s240 16 360 10 240-18 360-16 240 10 360 6v18Z"
        />
      </svg>
    </div>
  );
}

// The directory as a visitor sees it: the search, the week, the filters, the timeline and the map.
// `today` is the New York date the listings were read on.
export function DirectoryView({
  filters,
  directory,
  map,
  today,
}: {
  filters: Filters;
  directory: ReturnType<typeof buildDirectory>;
  map: MapData;
  today: string;
}) {
  const { dated, week, ongoing, counts } = directory;

  const facets: Facet[] = [
    {
      key: "borough",
      title: "Borough",
      options: BOROUGHS.map((b) => ({ value: b, label: b, count: counts.borough[b] ?? 0 })),
    },
    {
      key: "activity",
      title: "Activity",
      options: Object.entries({
        ...(filters.activity ? { [filters.activity]: 0 } : {}),
        ...counts.activity,
      })
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([activity, count]) => ({ value: activity, label: activity, count })),
    },
  ];

  const byDay = Map.groupBy(dated, (event) => event.day);
  const hasFilters = activeFilters(filters).length > 0;

  const dayLead = (day: string) =>
    day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : null;

  const boroughHref = (borough: string) => hrefFor({ ...filters, borough });
  const boroughHrefs = Object.fromEntries(BOROUGHS.map((b) => [b, boroughHref(b)]));

  return (
    <>
      <a href="#results" className="sr-only focus:not-sr-only focus:p-3">
        Skip to results
      </a>
      <Cover>
        <search>
          <form action="/" className="mt-6 flex w-full max-w-md gap-2">
            {Object.entries(filters).map(([k, v]) =>
              v && k !== "q" ? <input key={k} type="hidden" name={k} value={v} /> : null,
            )}
            <div className="flex-1">
              <Input
                name="q"
                defaultValue={filters.q}
                placeholder="Yoga, Harlem, running"
                aria-label="Search events"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </search>
      </Cover>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-16">
        <div className="grid events-grid gap-10">
          <section id="results" aria-label="Events" tabIndex={-1} className="min-w-0">
            <h2 className="sr-only">Events</h2>

            <div>
              <WeekStrip listings={week} filters={filters} />
            </div>

            <details className="group mt-4" open={hasFilters}>
              <summary className="flex cursor-pointer items-baseline justify-between gap-3 border-y-2 border-ink py-2 marker:content-none">
                <span className="font-heading text-base font-bold">Filters</span>
                {hasFilters && (
                  <span className="min-w-0 truncate text-sm text-muted-foreground">
                    {filterSummary(filters)}
                  </span>
                )}
                <span className="ml-auto text-sm font-semibold" aria-hidden="true">
                  <span className="group-open:hidden">Show</span>
                  <span className="hidden group-open:inline">Hide</span>
                </span>
              </summary>
              <div className="pt-5">
                <FilterColumn facets={facets} filters={filters} idPrefix="f" />
              </div>
            </details>

            <p className="mt-4 text-sm text-muted-foreground">
              {dated.length} {dated.length === 1 ? "event" : "events"}{" "}
              {filters.day ? "on this day" : "this week"}
              {ongoing.length > 0 && (
                <>
                  {" "}
                  ·{" "}
                  <a href="#ongoing" className="underline underline-offset-4">
                    {ongoing.length} ongoing {ongoing.length === 1 ? "program" : "programs"}
                  </a>
                </>
              )}
              {map.placed > 0 && (
                <span className="lg:hidden">
                  {" "}
                  ·{" "}
                  <a href="#map" className="underline underline-offset-4">
                    Map
                  </a>
                </span>
              )}
              {hasFilters && (
                <>
                  {" "}
                  <Link
                    href="/"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Clear filters
                  </Link>
                </>
              )}
            </p>
            {dated.length === 0 ? (
              <EmptyState filters={filters} />
            ) : (
              [...byDay.entries()].map(([day, rows]) => (
                <section key={day} className="relative mt-8 pl-6">
                  <span className="absolute top-3 left-0 size-2 bg-ink" aria-hidden="true" />
                  <span
                    className="absolute top-7 bottom-0 left-1 border-l border-dashed border-rule"
                    aria-hidden="true"
                  />
                  <h3 className="sticky top-0 z-10 bg-background py-1 font-heading text-lg font-bold">
                    {dayLead(day) && <span className="mr-2">{dayLead(day)}</span>}
                    <span className={dayLead(day) ? "font-normal text-muted-foreground" : ""}>
                      {longDay(day)}
                    </span>
                  </h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {rows.map((l) => (
                      <EventCard key={`${l.source}-${l.key}`} event={l} />
                    ))}
                  </ul>
                </section>
              ))
            )}
            <section id="ongoing" className="mt-10">
              <h3 className="font-heading text-lg font-bold">Ongoing programs</h3>
              {ongoing.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-3">
                  {ongoing.map((event) => (
                    <EventCard key={event.key} event={event} />
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No ongoing programs found.</p>
              )}
            </section>
          </section>

          <aside id="map" className="scroll-mt-4">
            <div className="lg:sticky lg:top-4">
              <h2 className="font-heading text-base font-bold">On the map</h2>
              <div className="mt-2">
                <EventMap data={map} boroughHrefs={boroughHrefs} />
              </div>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
