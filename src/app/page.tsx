import { Effect } from "effect";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { EventCard } from "@/components/event-card";
import { EventMap } from "@/components/event-map";
import { FilterColumn, type Facet } from "@/components/filter-column";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WeekStrip } from "@/components/week-strip";
import { addDays, longDay, nyToday } from "@/lib/dates";
import { activeFilters, DEFAULT_SCOPE, filterSummary } from "@/lib/listings/active-filters";
import { buildMapData } from "@/lib/listings/map";
import { hrefFor, parseFilters } from "@/lib/listings/params";
import { BOROUGHS, COST_LABEL, COST_STATUSES, type Filters } from "@/lib/listings/schema";
import { ListingRepo } from "@/server/listing-repo";
import { runServer } from "@/server/run";

const load = (filters: Filters) =>
  Effect.gen(function* () {
    const repo = yield* ListingRepo;
    return yield* repo.directory(filters);
  });

// The dark cover under the site header. It ends in a torn paper edge, like the main site.
function Cover({ children }: { children?: ReactNode }) {
  return (
    <div className="bg-cover text-cover-foreground">
      <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-8">
        <p className="font-heading text-lg font-bold text-amber">What&rsquo;s free in</p>
        <h1 className="display text-5xl sm:text-7xl">New York City martial arts</h1>
        <p className="mt-4 max-w-xl text-cover-foreground/80">
          Free classes, open mats and events across the five boroughs. Every free listing shows the
          sentence that says so.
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
  const { results, forWeek, counts } = await runServer(load(filters));

  const freeCount = (counts.cost.free ?? 0) + (counts.cost.free_with_registration ?? 0);
  const facets: Facet[] = [
    {
      key: "cost",
      title: "Cost",
      options: [
        { value: "", label: DEFAULT_SCOPE, count: freeCount },
        ...COST_STATUSES.map((s) => ({
          value: s,
          label: COST_LABEL[s],
          count: counts.cost[s] ?? 0,
          status: s,
        })),
      ],
    },
    {
      key: "borough",
      title: "Borough",
      options: BOROUGHS.map((b) => ({ value: b, label: b, count: counts.borough[b] ?? 0 })),
    },
    {
      key: "discipline",
      title: "Discipline",
      options: Object.entries(counts.discipline)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([d, n]) => ({ value: d, label: d, count: n })),
    },
  ];

  const byDay = Map.groupBy(results, (l) => l.day ?? "unscheduled");
  const undated = byDay.get("unscheduled")?.length ?? 0;
  const dated = results.length - undated;
  const hasFilters = activeFilters(filters).length > 0;

  const today = nyToday();
  const dayLead = (day: string) =>
    day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : null;

  const map = buildMapData(results);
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
                placeholder="Judo, Harlem, tai chi"
                aria-label="Search listings"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </search>
      </Cover>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-16">
        <div className="grid events-grid gap-10">
          <section id="results" aria-label="Events" tabIndex={-1} className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-2xl font-bold">Events</h2>
              <Link href="/submit" className={buttonVariants({ variant: "outline", size: "lg" })}>
                <PlusIcon aria-hidden="true" />
                Submit event
              </Link>
            </div>

            <div className="mt-4">
              <WeekStrip listings={forWeek} filters={filters} />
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
              {dated} {dated === 1 ? "session" : "sessions"} this week
              {undated > 0 && (
                <>
                  {" "}
                  ·{" "}
                  <a href="#unscheduled" className="underline underline-offset-4">
                    {undated} {undated === 1 ? "program" : "programs"} with schedules to confirm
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
            {[...results, ...forWeek].some((l) => l.isSample) && (
              <p className="mt-1 text-xs text-muted-foreground">
                Sample data: invented listings, no source links.
              </p>
            )}

            {results.length === 0 ? (
              <EmptyState filters={filters} />
            ) : (
              [...byDay.entries()].map(([day, rows]) => (
                <section
                  key={day}
                  id={day === "unscheduled" ? "unscheduled" : undefined}
                  className="relative mt-8 pl-6"
                >
                  <span className="absolute top-3 left-0 size-2 bg-ink" aria-hidden="true" />
                  <span
                    className="absolute top-7 bottom-0 left-1 border-l border-dashed border-rule"
                    aria-hidden="true"
                  />
                  <h3 className="sticky top-0 z-10 bg-background py-1 font-heading text-lg font-bold">
                    {day === "unscheduled" ? (
                      "Schedule not confirmed"
                    ) : (
                      <>
                        {dayLead(day) && <span className="mr-2">{dayLead(day)}</span>}
                        <span className={dayLead(day) ? "font-normal text-muted-foreground" : ""}>
                          {longDay(day)}
                        </span>
                      </>
                    )}
                  </h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {rows.map((l) => (
                      <EventCard key={l.sessionId} listing={l} />
                    ))}
                  </ul>
                </section>
              ))
            )}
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
