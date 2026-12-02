import { Effect } from "effect";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { EventCard } from "@/components/event-card";
import { EventMap } from "@/components/event-map";
import { FilterColumn, type Facet } from "@/components/filter-column";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WeekStrip } from "@/components/week-strip";
import { addDays, longDay, nyToday } from "@/lib/dates";
import { activeFilters, filterSummary } from "@/lib/events/active-filters";
import { buildDirectory } from "@/lib/events/directory";
import { buildMapData } from "@/lib/events/map";
import { hrefFor, parseFilters } from "@/lib/events/params";
import { BOROUGHS } from "@/lib/listings/schema";
import { load } from "@/server/db";
import { upcoming } from "@/server/events/public";
import { externalUpcoming } from "@/server/external-feed";

export const metadata = {
  title: "Free fitness events in New York City",
  description: "Find free fitness events and ongoing programs across the five boroughs.",
};

// The dark cover under the site header. It ends in a torn paper edge, like the main site.
function Cover({ children }: { children?: ReactNode }) {
  return (
    <div className="bg-cover text-cover-foreground">
      <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-8">
        <p className="font-heading text-lg font-bold text-amber">What&rsquo;s happening in</p>
        <h1 className="display text-5xl sm:text-7xl">New York City</h1>
        <p className="mt-4 max-w-xl text-cover-foreground/80">
          Free fitness events and ongoing programs across the five boroughs.
        </p>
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

// The page frame renders instantly. The listings depend on today's date and the URL, so they stream in.
export default function Home(props: PageProps<"/">) {
  return (
    <Suspense fallback={<Cover />}>
      <Directory searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Directory({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const filters = parseFilters(await searchParams);
  const [native, external] = await Promise.allSettled([
    load(upcoming({})),
    Effect.runPromise(externalUpcoming()),
  ]);
  if (native.status === "rejected") {
    // oxlint-disable-next-line no-console -- report a failed read without hiding the external feed
    console.error("Could not read native upcoming events", native.reason);
  }
  if (external.status === "rejected") {
    // oxlint-disable-next-line no-console -- report a failed read without hiding native events
    console.error("Could not read external upcoming events", external.reason);
  }
  const { dated, week, ongoing, counts } = buildDirectory(
    native.status === "fulfilled" ? native.value.cards : [],
    external.status === "fulfilled" ? [...external.value.dated, ...external.value.undated] : [],
    filters,
  );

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

  const today = nyToday();
  const dayLead = (day: string) =>
    day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : null;

  const map = buildMapData([...dated, ...ongoing]);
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
            <h2 className="font-heading text-2xl font-bold">Events</h2>

            <div className="mt-4">
              <WeekStrip listings={week} filters={filters} />
            </div>

            <details className="group mt-4" open={hasFilters}>
              <summary className="flex cursor-pointer items-baseline justify-between gap-3 border-y-2 border-ink py-2 marker:content-none">
                <span className="font-heading text-base font-bold">Filters</span>
                <span className="min-w-0 truncate text-sm text-muted-foreground">
                  {filterSummary(filters)}
                </span>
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

          <aside className="order-first lg:order-last">
            <div className="lg:sticky lg:top-4">
              <h2 className="font-heading text-base font-bold">On the map</h2>
              <div className="mt-2">
                <EventMap data={map} boroughHrefs={boroughHrefs} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {map.placed} of {map.placed + map.unplaced}{" "}
                {map.placed + map.unplaced === 1 ? "listing has" : "listings have"} a mapped
                location.
                {map.unplacedByBorough.length > 0 && (
                  <>
                    {" "}
                    Without one:{" "}
                    {map.unplacedByBorough.map(({ borough, count }, i) => (
                      <span key={borough}>
                        {i > 0 && ", "}
                        <Link href={boroughHref(borough)} className="underline underline-offset-4">
                          {borough} {count}
                        </Link>
                      </span>
                    ))}
                    .
                  </>
                )}
              </p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
