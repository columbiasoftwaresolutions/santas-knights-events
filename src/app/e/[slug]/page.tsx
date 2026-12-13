import type { Metadata, ResolvingMetadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { currentAccount } from "@/server/auth";
import { load } from "@/server/db";
import { eventBySlug } from "@/server/events/public";

import { EventFrame, EventView } from "./event-view";
import { shareDescription } from "./facts";

const getEvent = cache(async (slug: string) => {
  await connection();
  return load(eventBySlug(slug));
});

// What a link to the event shows where it is shared: the title, and one line of what, who, when
// and where. A page's openGraph replaces the layout's whole object, so the site name and the
// share image are carried over from it.
export async function generateMetadata(
  { params, searchParams }: PageProps<"/e/[slug]">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { slug } = await params;
  const [event, site, { meeting }] = await Promise.all([getEvent(slug), parent, searchParams]);
  const description = shareDescription(
    event,
    event.booking === "each_date" && typeof meeting === "string" ? meeting : undefined,
  );
  return {
    title: event.title,
    description,
    openGraph: {
      title: event.title,
      description,
      type: "website",
      locale: site.openGraph?.locale ?? "en_US",
      ...(site.openGraph?.siteName && { siteName: site.openGraph.siteName }),
      images: site.openGraph?.images ?? [],
    },
  };
}

export default function Page({ params, searchParams }: PageProps<"/e/[slug]">) {
  return (
    <EventFrame>
      <Suspense fallback={<p>Loading event…</p>}>
        <Event params={params} searchParams={searchParams} />
      </Suspense>
    </EventFrame>
  );
}

async function Event({ params, searchParams }: PageProps<"/e/[slug]">) {
  const { slug } = await params;
  const [event, account, { meeting }] = await Promise.all([
    getEvent(slug),
    currentAccount(),
    searchParams,
  ]);
  return (
    <EventView
      slug={slug}
      event={event}
      account={account}
      meetingId={typeof meeting === "string" ? meeting : undefined}
    />
  );
}
