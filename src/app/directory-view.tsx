import Link from "next/link";
import type { ReactNode } from "react";

import { ClassBelt } from "@/components/class-belt";
import { EmptyState } from "@/components/empty-state";
import { EventCard } from "@/components/event-card";
import { EventMap } from "@/components/event-map";
import { FilterColumn, type Facet } from "@/components/filter-column";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WeekStrip } from "@/components/week-strip";
import { addDays, longDay } from "@/lib/dates";
import { activeFilters, filterSummary } from "@/lib/events/active-filters";
import type { buildDirectory } from "@/lib/events/directory";
import type { MapData } from "@/lib/events/map";
import { hrefFor, toggleHref } from "@/lib/events/params";
import { TIMES, type Filters } from "@/lib/events/schema";
import { BOROUGHS } from "@/lib/listings/schema";

// The page under the cover. The space above the organizer band is the page end.
const MAIN = "shell flex-1 pt-6 pb-16 sm:pt-8 sm:pb-24";
// The list beside the map. The search box in the cover sits on the same columns.
const COLUMNS = "grid events-grid gap-10 lg:gap-12";

// The dark cover under the site header. It ends in a torn paper edge, like the main site.
function Cover({ children }: { children?: ReactNode }) {
  return (
    <div className="bg-cover text-cover-foreground on-cover">
      <div className="shell pt-6 pb-8 sm:pt-8">
        <div className="grid events-grid items-center lg:gap-12">
          <h1 className="type-display">
            Free martial arts
            <br />
            &amp; fitness in NYC
          </h1>
          <div className="hidden lg:block">
            <ClassBelt />
          </div>
        </div>
        {children}
      </div>
      {/* The headline's line height is not a whole number of pixels, so the cover can end between
          two. The edge sits 1px low and covers the seam; the paper under it is the same colour. */}
      <svg
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        className="relative top-px block h-5 w-full text-background"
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

// The search box, as wide as the list under it. Without `filters` it is the box of the loading
// page: nothing typed yet and no filters to carry along.
function SearchForm({ filters }: { filters?: Filters }) {
  return (
    <div className="mt-6 grid events-grid gap-3 sm:mt-8 lg:gap-12">
      <search>
        <form action="/" className="flex w-full gap-3">
          {Object.entries(filters ?? {}).map(([k, v]) =>
            v && k !== "q" ? <input key={k} type="hidden" name={k} value={v} /> : null,
          )}
          <div className="min-w-0 flex-1">
            <Input
              name="q"
              defaultValue={filters?.q}
              placeholder="Class or place"
              aria-label="Search by class, host or place"
            />
          </div>
          <Button type="submit">Search</Button>
        </form>
      </search>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-5 lg:justify-center">
        <Link
          href={toggleHref(filters ?? {}, "activity", "Martial arts")}
          className={buttonVariants({ variant: "cover", size: "lg" })}
        >
          {filters?.activity === "Martial arts" ? "All activities" : "Find martial arts"}
        </Link>
        <Link
          href="/organize"
          className="py-3 text-sm font-semibold underline underline-offset-4 hover:decoration-2"
        >
          Teach a free class
        </Link>
      </div>
    </div>
  );
}

// What a visitor sees until the listings arrive: the real cover and search box, then the week
// strip, the filter row and the map drawn as empty rules at their final sizes, so nothing jumps
// when the listings replace them. The page is a screen tall, which keeps the footer out of sight.
export function DirectoryShell() {
  return (
    <>
      <Cover>
        <SearchForm />
      </Cover>
      <main className={`min-h-dvh ${MAIN}`} aria-busy="true">
        <div className={COLUMNS}>
          <div className="min-w-0">
            <div className="grid grid-cols-7 border-y-2 border-ink" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  className="min-h-24 border-l border-rule first:border-l-0 sm:min-h-28"
                />
              ))}
            </div>
            <div className="border-b border-rule py-3" aria-hidden="true">
              <span className="block h-5" />
            </div>
            <p className="mt-2 py-2 text-sm text-muted-foreground">Loading this week…</p>
          </div>
          <div className="hidden lg:block" aria-hidden="true">
            <div className="border-t-2 border-ink pt-3">
              <span className="block h-4" />
            </div>
            <div className="mt-3 map-frame w-full border border-rule bg-muted" />
          </div>
        </div>
      </main>
    </>
  );
}

// The directory as a visitor sees it: the search, the week, the filters, the timeline and the map,
// then the invitation to organizers. `today` is the New York date the listings were read on.
// `failed` says a read was refused, so an empty list is not reported as "nothing is listed".
export function DirectoryView({
  filters,
  directory,
  map,
  today,
  failed = false,
}: {
  filters: Filters;
  directory: ReturnType<typeof buildDirectory>;
  map: MapData;
  today: string;
  failed?: boolean;
}) {
  const { dated, week, ongoing, counts } = directory;

  const periods = {
    Morning: "Before noon",
    Afternoon: "Noon to 5 pm",
    Evening: "5 pm and later",
  };
  const facets: Facet[] = [
    {
      key: "time",
      title: "Start time",
      options: TIMES.map((time) => ({
        value: time,
        label: periods[time],
        count: counts.time[time],
      })),
    },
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
        .map(([activity, count]) => ({
          value: activity,
          label: activity === "Martial arts" ? "Martial arts (incl. boxing and tai chi)" : activity,
          count,
        })),
    },
  ];

  const byDay = Map.groupBy(dated, (event) => event.day);
  const active = activeFilters(filters);
  const hasFilters = active.length > 0;
  const onlyOngoing = dated.length === 0 && ongoing.length > 0 && !filters.day;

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
        <SearchForm filters={filters} />
      </Cover>

      <main className={MAIN}>
        <div className={COLUMNS}>
          <section id="results" aria-label="Events" tabIndex={-1} className="min-w-0 scroll-mt-4">
            <h2 className="sr-only">Events</h2>

            {/* The strip's bottom rule is the top of the filter row: one block of controls. */}
            {!onlyOngoing && <WeekStrip listings={week} filters={filters} today={today} />}
            <details className="group" key={hrefFor(filters)}>
              <summary className="group/summary flex items-baseline justify-between gap-3 border-b border-rule py-3">
                <span className="min-w-0 font-semibold">
                  {hasFilters ? "Filters" : "Time, borough & activity"}
                </span>
                {hasFilters && (
                  <span className="min-w-0 truncate text-sm text-muted-foreground">
                    {filterSummary(filters)}
                  </span>
                )}
                <span
                  className="ml-auto text-sm font-semibold decoration-2 underline-offset-4 group-hover/summary:underline group-active/summary:underline"
                  aria-hidden="true"
                >
                  <span className="group-open:hidden">Show</span>
                  <span className="hidden group-open:inline">Hide</span>
                </span>
              </summary>
              <div className="pt-5 pb-2">
                <FilterColumn facets={facets} filters={filters} idPrefix="f" />
              </div>
            </details>

            {/* With nothing listed and nothing filtered, the empty state says it once. */}
            {(dated.length > 0 || hasFilters || onlyOngoing) && (
              <p className="mt-2 flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
                {onlyOngoing ? (
                  failed ? (
                    "Showing ongoing programs"
                  ) : (
                    "No confirmed dates this week"
                  )
                ) : (
                  <>
                    {dated.length} {dated.length === 1 ? "event" : "events"}{" "}
                    {filters.day ? "on this day" : "this week"}
                  </>
                )}
                {ongoing.length > 0 && !onlyOngoing && (
                  <a href="#ongoing" className="inline-block py-2 link">
                    {ongoing.length} ongoing {ongoing.length === 1 ? "program" : "programs"}
                  </a>
                )}
                {map.placed > 0 && (
                  <span className="lg:hidden">
                    <a href="#map" className="inline-block py-2 link">
                      Map
                    </a>
                  </span>
                )}
                {hasFilters && (
                  <Link href="/" className="inline-block py-2 link">
                    Clear filters
                  </Link>
                )}
              </p>
            )}
            {failed && (dated.length > 0 || onlyOngoing) && (
              <p className="text-sm text-muted-foreground">
                Some events could not be loaded just now.
              </p>
            )}

            {onlyOngoing ? null : dated.length === 0 ? (
              <EmptyState filters={filters} failed={failed} otherDays={week.length > 0} />
            ) : (
              [...byDay.entries()].map(([day, rows], index) => {
                const lead = dayLead(day);
                return (
                  // Days are the chapters of the list: 48px apart, each opened by one ink rule.
                  <section key={day} className={index === 0 ? "mt-4" : "mt-8 sm:mt-12"}>
                    <h3 className="sticky top-0 z-10 flex flex-wrap items-baseline gap-x-3 border-b-2 border-ink bg-background py-2 before:absolute before:-inset-x-3 before:inset-y-0 before:-z-10 before:bg-background">
                      {lead && <span className="type-heading">{lead}</span>}
                      <span className={lead ? "text-muted-foreground" : "type-heading"}>
                        {longDay(day)}
                      </span>
                    </h3>
                    <ul>
                      {rows.map((l) => (
                        <EventCard key={`${l.source}-${l.key}`} event={l} />
                      ))}
                    </ul>
                  </section>
                );
              })
            )}

            {ongoing.length > 0 && (
              <section
                id="ongoing"
                className={onlyOngoing ? "mt-4 scroll-mt-4" : "mt-12 scroll-mt-4 sm:mt-16"}
              >
                <h3 className="type-heading">Ongoing programs</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Open a program to check its next class with the organizer.
                </p>
                <ul className="mt-3 border-t-2 border-ink">
                  {ongoing.map((event) => (
                    <EventCard key={event.key} event={event} />
                  ))}
                </ul>
              </section>
            )}
          </section>

          {map.placed > 0 ? (
            <aside id="map" className="scroll-mt-4">
              <div className="lg:sticky lg:top-4">
                <h2 className="border-t-2 border-ink pt-3 type-subhead">On the map</h2>
                <div className="mt-3">
                  <EventMap data={map} boroughHrefs={boroughHrefs} />
                </div>
              </div>
            </aside>
          ) : map.unplacedByBorough.length > 0 ? (
            <aside id="map" aria-labelledby="borough-heading">
              <h2 id="borough-heading" className="border-t-2 border-ink pt-3 type-subhead">
                Browse by borough
              </h2>
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {map.unplacedByBorough.map(({ borough, count }) => (
                  <li key={borough}>
                    <Link
                      href={toggleHref(filters, "borough", borough)}
                      className="flex items-center justify-between gap-3 py-3 link"
                    >
                      {filters.borough === borough ? "All boroughs" : borough}
                      {filters.borough !== borough && <span>{count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted-foreground">
                Check the organizer’s page for the exact meeting place.
              </p>
            </aside>
          ) : null}
        </div>
      </main>

      {/* The one red field on the site. It closes the list, where someone who read the whole week
          and thought "my club should be here" is standing. */}
      <section
        aria-labelledby="organize-band"
        className="bg-primary text-primary-foreground on-primary"
      >
        <div className="shell flex flex-wrap items-end justify-between gap-6 py-12 sm:py-16">
          <div>
            <h2 id="organize-band" className="type-title">
              Teach a free class in your neighborhood.
            </h2>
            <p className="mt-3 max-w-prose">
              Set how many can come, keep a waitlist, and check people in at the door with the code
              on their ticket.
            </p>
          </div>
          <Link href="/organize/new" className={buttonVariants({ variant: "paper" })}>
            List an event
          </Link>
        </div>
      </section>
    </>
  );
}
