import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { currentAccount } from "@/server/auth";
import { load } from "@/server/db";
import { eventBySlug } from "@/server/events/public";

import { EventFrame, EventView } from "./event-view";

const getEvent = cache(async (slug: string) => {
  await connection();
  return load(eventBySlug(slug));
});

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  return {
    title: event.title,
    description:
      event.description.slice(0, 160) ||
      `Free ${event.activity.toLowerCase()} with ${event.organizer} at ${event.venue}.`,
  };
}

export default function Page({ params }: PageProps<"/e/[slug]">) {
  return (
    <EventFrame>
      <Suspense fallback={<p>Loading event…</p>}>
        <Event params={params} />
      </Suspense>
    </EventFrame>
  );
}

async function Event({ params }: { params: PageProps<"/e/[slug]">["params"] }) {
  const { slug } = await params;
  const [event, account] = await Promise.all([getEvent(slug), currentAccount()]);
  return <EventView slug={slug} event={event} account={account} />;
}
