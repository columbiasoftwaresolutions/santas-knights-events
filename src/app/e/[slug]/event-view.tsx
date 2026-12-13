import Link from "next/link";
import type { ReactNode } from "react";

import { OutboundLink } from "@/components/outbound-link";
import { buttonVariants } from "@/components/ui/button";
import { longDay } from "@/lib/dates";
import { timeRange, timesAre } from "@/lib/events/display";
import { eventHref } from "@/lib/events/params";
import type { EventPage } from "@/lib/events/schema";
import type { Account } from "@/server/auth";

import { report, rsvp } from "./actions";
import { bookingDate, dateStatus, eventDates } from "./facts";
import { ReportForm } from "./report-form";
import { RsvpForm } from "./rsvp-form";

// The frame of the event page, which shows before the event has loaded.
export function EventFrame({ children }: { children: ReactNode }) {
  return (
    <main className="shell flex-1 page-y">
      <Link href="/" className="-my-2 inline-block py-2 text-sm link">
        All events
      </Link>
      <div className="mt-4">{children}</div>
    </main>
  );
}

// One row of the fact sheet: a small caption, then the fact in larger type.
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-baseline gap-x-6 gap-y-1 border-b border-rule py-3 sm:grid-cols-6 sm:py-4">
      <dt className="type-label text-muted-foreground">{label}</dt>
      <dd className="sm:col-span-5">{children}</dd>
    </div>
  );
}

// One event as a visitor sees it. `account` is who is signed in, or null.
//
// The order is the order someone decides in: when, where and whether there is room, then the
// RSVP box, then the organizer’s description and the full list of dates. From lg
// the RSVP box sits beside all of it.
export function EventView({
  slug,
  event,
  account,
  meetingId,
}: {
  slug: string;
  event: EventPage;
  account: Account | null;
  meetingId?: string | undefined;
}) {
  const cancelled = event.status === "cancelled";
  const openOfferings = event.offerings.filter((offering) => offering.open);
  const place = [
    ...new Set(
      [event.address, event.borough, event.city].filter((value) => value && value !== event.venue),
    ),
  ].join(", ");
  const dates = eventDates(event);
  const eachDate = event.booking === "each_date";
  const { lead, selectedId, missing } = bookingDate(dates, eachDate ? meetingId : undefined);
  const returnTo = eventHref(slug, eachDate && !missing ? meetingId : undefined);
  const signIn = `/sign-in?next=${encodeURIComponent(returnTo)}`;
  const leadStatus = lead && dateStatus(lead, cancelled);
  const off = leadStatus?.cancelled ? "text-muted-foreground line-through" : undefined;
  const otherDates = eachDate && openOfferings.length > 0 && !selectedId && meetingId && !missing;

  return (
    <>
      <header>
        <p className="font-semibold text-green">
          Free {event.activity === "Other" ? "event" : event.activity.toLowerCase()}
        </p>
        <h1 className="mt-2 max-w-3xl type-title wrap-anywhere">{event.title}</h1>
        <p className="mt-3 font-semibold wrap-anywhere">Hosted by {event.organizer}</p>
        {openOfferings.length > 0 && !cancelled && (
          <a href="#rsvp" className="mt-1 inline-block py-3 text-sm link lg:hidden">
            Go to RSVP
          </a>
        )}
        {cancelled && (
          <p className="mt-4 border-l-4 border-destructive pl-3 type-subhead text-destructive">
            This event has been cancelled.
          </p>
        )}
      </header>

      <div className="mt-8 grid events-grid gap-y-10 sm:mt-10 lg:gap-x-12 lg:gap-y-0">
        <dl className="min-w-0 border-t-2 border-ink wrap-anywhere lg:col-start-1">
          {missing && (
            <Fact label="Date">
              <p>That date is no longer listed. Check the schedule before you sign up.</p>
            </Fact>
          )}
          {lead && (
            <Fact label="When">
              {/* A date that is off is struck through, so nobody reads it as the plan. */}
              <p className={off ? `type-subhead ${off}` : "type-subhead"}>
                {longDay(lead.meeting.day)}
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <span className={off}>
                  {timeRange(lead.meeting.startTime, lead.meeting.endTime)}
                </span>
                {dates.length > 1 && (
                  <a href="#dates" className="-my-2 inline-block py-2 text-sm link">
                    All {dates.length} dates
                  </a>
                )}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{timesAre(event.timezone)}</p>
            </Fact>
          )}
          <Fact label="Where">
            <p className="type-subhead">{event.venue}</p>
            {place && <p className="mt-1">{place}</p>}
            <p className="mt-1 text-sm">
              <OutboundLink
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  [event.venue, place, "NY"].filter(Boolean).join(", "),
                )}`}
                className="-my-2 inline-block py-2 link"
              >
                Directions
              </OutboundLink>
            </p>
          </Fact>
          {event.ages && <Fact label="Ages">{event.ages}</Fact>}
          {event.whatToBring && <Fact label="Bring">{event.whatToBring}</Fact>}
          {leadStatus && !cancelled && (
            <Fact label="Spots">
              <p className="type-subhead">{leadStatus.text}</p>
              {otherDates && <p className="mt-1 text-sm">You can still choose another date.</p>}
            </Fact>
          )}
        </dl>

        {!cancelled && (
          <section
            id="rsvp"
            aria-labelledby="rsvp-heading"
            className="min-w-0 scroll-mt-4 lg:col-start-2 lg:row-span-2 lg:row-start-1"
          >
            <div className="border-t-4 border-primary bg-card p-5 sm:p-6 lg:sticky lg:top-4">
              <h2 id="rsvp-heading" className="type-heading">
                {openOfferings.length ? "Free RSVP" : "Registration closed"}
              </h2>
              <div className="mt-4 space-y-4">
                {openOfferings.length > 0 && event.booking === "course" && (
                  <p>One RSVP covers every date in this course.</p>
                )}
                {openOfferings.length === 0 ? (
                  <Link href="/" className="inline-block py-2 link">
                    Find another class
                  </Link>
                ) : account ? (
                  <RsvpForm
                    action={rsvp.bind(null, slug)}
                    offerings={openOfferings}
                    key={returnTo}
                    eachDate={eachDate}
                    selectedId={selectedId}
                  />
                ) : (
                  <>
                    <p>
                      Sign up for yourself or your family. Each person gets their own ticket or
                      waitlist spot.
                    </p>
                    <Link href={signIn} className={buttonVariants({ size: "cta" })}>
                      Sign in to RSVP
                    </Link>
                    <p className="text-center text-sm">
                      New here?{" "}
                      <Link
                        className="inline-block py-2 link"
                        href={`/sign-up?next=${encodeURIComponent(returnTo)}`}
                      >
                        Create an account
                      </Link>
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {(event.description || dates.length > 1) && (
          <div className="flex min-w-0 flex-col gap-10 lg:col-start-1 lg:mt-12">
            {event.description && (
              <section aria-labelledby="about-heading">
                <h2 id="about-heading" className="type-label text-muted-foreground">
                  About
                </h2>
                <p className="mt-3 type-prose wrap-anywhere whitespace-pre-wrap">
                  {event.description}
                </p>
              </section>
            )}
            {dates.length > 1 && (
              <section id="dates" aria-labelledby="dates-heading" className="scroll-mt-4">
                <h2 id="dates-heading" className="type-label text-muted-foreground">
                  All dates
                </h2>
                <ul className="mt-3 divide-y divide-rule border-y border-rule">
                  {dates.map((date) => {
                    const status = dateStatus(date, cancelled);
                    return (
                      <li
                        key={date.meeting.id}
                        className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
                      >
                        <p
                          className={
                            status.live
                              ? "flex flex-wrap items-baseline gap-x-2"
                              : "flex flex-wrap items-baseline gap-x-2 text-muted-foreground"
                          }
                        >
                          <span className="font-semibold">{longDay(date.meeting.day)}</span>
                          <span className="text-sm">
                            {timeRange(date.meeting.startTime, date.meeting.endTime)}
                          </span>
                        </p>
                        {eachDate && status.live && date.offering.open && !account ? (
                          <Link
                            href={`/sign-in?next=${encodeURIComponent(eventHref(slug, date.meeting.id))}`}
                            className="py-2 text-sm link"
                          >
                            {status.text}{" "}
                            <span className="sr-only">
                              Sign in for {longDay(date.meeting.day)} at{" "}
                              {timeRange(date.meeting.startTime, null)}
                            </span>
                          </Link>
                        ) : (
                          <p
                            className={
                              status.live
                                ? "text-sm font-semibold"
                                : status.cancelled
                                  ? "text-sm font-semibold text-destructive"
                                  : "text-sm text-muted-foreground"
                            }
                          >
                            {status.text}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
      <details className="mt-10 max-w-prose border-t border-rule pt-2">
        <summary className="disclosure py-2 text-sm">Report this event</summary>
        {account ? (
          <ReportForm action={report.bind(null, slug)} />
        ) : (
          <p className="text-sm">
            <Link
              href={`/sign-in?next=${encodeURIComponent(`${returnTo}#report`)}`}
              className="inline-block py-2 link"
            >
              Sign in to report
            </Link>{" "}
            or{" "}
            <a
              href={`mailto:contact@santasknights.org?subject=${encodeURIComponent(`Problem with ${event.title} (${slug})`)}`}
              className="inline-block py-2 link"
            >
              email Santa’s Knights
            </a>
            .
          </p>
        )}
      </details>
    </>
  );
}
