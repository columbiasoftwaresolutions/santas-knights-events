import { Effect } from "effect";
import { connection } from "next/server";
import { Suspense } from "react";

import { nyToday } from "@/lib/dates";
import { buildDirectory } from "@/lib/events/directory";
import { buildMapData } from "@/lib/events/map";
import { parseFilters } from "@/lib/events/params";
import { load } from "@/server/db";
import { upcoming } from "@/server/events/public";
import { externalUpcoming } from "@/server/external-feed";

import { DirectoryShell, DirectoryView } from "./directory-view";

// No title here: a layout's title template skips the page beside it, so a title set here would
// lose the site name. The home page takes the layout's default, which carries it.
export const metadata = {
  description:
    "Find free martial arts classes, fitness events and ongoing programs across the five boroughs.",
};

// The page frame renders instantly: the cover, the search box and the empty rules of the list. The
// listings depend on today's date and the URL, so they stream in.
export default function Home(props: PageProps<"/">) {
  return (
    <Suspense fallback={<DirectoryShell />}>
      <Directory searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Directory({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const filters = parseFilters(await searchParams);
  const [native, external] = await Promise.allSettled([
    load(upcoming()),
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
  const directory = buildDirectory(
    native.status === "fulfilled" ? native.value : [],
    external.status === "fulfilled" ? [...external.value.dated, ...external.value.undated] : [],
    filters,
  );

  return (
    <DirectoryView
      filters={filters}
      directory={directory}
      map={buildMapData([...directory.dated, ...directory.ongoing])}
      today={nyToday()}
      // A refused read must not be reported as "nothing is listed".
      failed={native.status === "rejected" || external.status === "rejected"}
    />
  );
}
