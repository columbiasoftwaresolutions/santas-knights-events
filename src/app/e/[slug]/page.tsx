import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { longDay } from "@/lib/dates";
import { availability, timeRange } from "@/lib/events/display";
import { currentAccount } from "@/server/auth";
import { load } from "@/server/db";
import { eventBySlug } from "@/server/events/public";

import { rsvp } from "./actions";
import { RsvpForm } from "./rsvp-form";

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
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-primary underline underline-offset-4">
        All events
      </Link>
      <Suspense fallback={<p>Loading event…</p>}>
        <Event params={params} />
      </Suspense>
    </main>
  );
}

async function Event({ params }: { params: PageProps<"/e/[slug]">["params"] }) {
  const { slug } = await params;
  const [event, account] = await Promise.all([getEvent(slug), currentAccount()]);
  const openOfferings = event.offerings.filter((offering) => offering.open);
  const cancelled = event.status === "cancelled";

  return (
    <>
      <header className="space-y-3">
        <p className="text-sm font-semibold text-muted-foreground">{event.activity}</p>
        <h1 className="display text-4xl sm:text-6xl">{event.title}</h1>
        <p>Hosted by {event.organizer}</p>
        {cancelled && (
          <p className="font-semibold text-destructive">This event has been cancelled.</p>
        )}
      </header>

      <section className="space-y-3 border-t-2 border-ink pt-5">
        <h2 className="font-heading text-xl font-bold">Dates</h2>
        <p className="text-sm text-muted-foreground">{event.timezone.replaceAll("_", " ")}</p>
        <ul className="divide-y divide-rule">
          {event.offerings.flatMap((offering) =>
            offering.meetings.map((meeting) => (
              <li key={meeting.id} className="py-2">
                <p className="font-semibold">{longDay(meeting.day)}</p>
                <p className="text-sm">{timeRange(meeting.startTime, meeting.endTime)}</p>
                <p className="text-sm text-muted-foreground">
                  {meeting.cancelled || cancelled
                    ? "Cancelled"
                    : meeting.started
                      ? "Started"
                      : availability(offering)}
                </p>
              </li>
            )),
          )}
        </ul>
      </section>

      <section className="space-y-2 border-t border-rule pt-5">
        <h2 className="font-heading text-xl font-bold">Location</h2>
        <p className="font-semibold">{event.venue}</p>
        <p>{[event.address, event.borough, event.city].filter(Boolean).join(", ")}</p>
      </section>

      <section className="space-y-3 border-t border-rule pt-5">
        <h2 className="font-heading text-xl font-bold">About this event</h2>
        {event.description && <p className="whitespace-pre-wrap">{event.description}</p>}
        {event.ages && (
          <p>
            <strong>Ages</strong> · {event.ages}
          </p>
        )}
        {event.whatToBring && (
          <p>
            <strong>What to bring</strong> · {event.whatToBring}
          </p>
        )}
      </section>

      {!cancelled && (
        <section className="space-y-3 border-t-2 border-ink pt-5">
          <h2 className="font-heading text-xl font-bold">RSVP</h2>
          {openOfferings.length === 0 ? (
            <p>Registration is closed.</p>
          ) : account ? (
            <>
              {event.booking === "course" && <p>One RSVP covers all dates in this course.</p>}
              <RsvpForm
                action={rsvp.bind(null, slug)}
                offerings={openOfferings}
                eachDate={event.booking === "each_date"}
              />
            </>
          ) : (
            <Link
              href={`/sign-in?next=${encodeURIComponent(`/e/${slug}`)}`}
              className={buttonVariants()}
            >
              Sign in to RSVP
            </Link>
          )}
        </section>
      )}
    </>
  );
}
