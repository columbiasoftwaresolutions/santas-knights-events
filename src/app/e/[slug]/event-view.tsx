import Link from "next/link";
import type { ReactNode } from "react";

import { OutboundLink } from "@/components/outbound-link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { longDay } from "@/lib/dates";
import { availability, timeRange, timesAre } from "@/lib/events/display";
import type { EventPage } from "@/lib/events/schema";
import type { Account } from "@/server/auth";

import { rsvp } from "./actions";
import { RsvpForm } from "./rsvp-form";

// The frame of the event page, which shows before the event has loaded.
export function EventFrame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-primary underline underline-offset-4">
        All events
      </Link>
      {children}
    </main>
  );
}

// One event as a visitor sees it. `account` is who is signed in, or null.
export function EventView({
  slug,
  event,
  account,
}: {
  slug: string;
  event: EventPage;
  account: Account | null;
}) {
  const openOfferings = event.offerings.filter((offering) => offering.open);
  const cancelled = event.status === "cancelled";
  const place = [event.address, event.borough, event.city].filter(Boolean).join(", ");

  return (
    <>
      <header className="space-y-3">
        <h1 className="display text-4xl sm:text-6xl">{event.title}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Badge>{event.activity}</Badge>
          <p>Hosted by {event.organizer}</p>
        </div>
        {cancelled && (
          <p className="font-semibold text-destructive">This event has been cancelled.</p>
        )}
      </header>

      <section className="space-y-3 border-t-2 border-ink pt-5">
        <h2 className="font-heading text-xl font-bold">Dates</h2>
        <p className="text-sm text-muted-foreground">{timesAre(event.timezone)}</p>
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

      {!cancelled && (
        <section id="rsvp" className="space-y-3 border-t border-rule pt-5">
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
      <section className="space-y-2 border-t border-rule pt-5">
        <h2 className="font-heading text-xl font-bold">Location</h2>
        <p className="font-semibold">{event.venue}</p>
        {place && <p>{place}</p>}
        <OutboundLink
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            [event.venue, place, "NY"].filter(Boolean).join(", "),
          )}`}
          className="text-sm font-semibold text-primary"
        >
          Directions
        </OutboundLink>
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
    </>
  );
}
