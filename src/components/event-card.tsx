import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";

import type { DirectoryEvent } from "@/lib/events/directory";
import { availability, timeRange } from "@/lib/events/display";
import { cardAnchor, mapEventId } from "@/lib/events/map";
import { eventHref } from "@/lib/events/params";
import { parseHttpUrl } from "@/lib/listings/url";

import { OutboundLink } from "./outbound-link";
import { buttonVariants } from "./ui/button";

// A title is a heading first, so it carries no rule until it is pointed at or pressed.
const titleLink = "decoration-2 underline-offset-4 hover:underline active:underline";

// "nycgovparks.org" from a registration link, so the button that leaves the site says where to.
const hostOf = (url: string) => parseHttpUrl(url)?.hostname.replace(/^www\./, "");

// One listing in the timeline: a ruled row, not a box. The row a map pin points at is tinted, and
// pointing at a row inks its rule while the map lights its pin.
export function EventCard({ event }: { event: DirectoryEvent }) {
  const neighborhood = event.source === "external" ? event.neighborhood : null;
  const where = [
    ...new Set(
      [...(event.venue?.split(", ") ?? []), neighborhood, event.borough ?? event.city].filter(
        Boolean,
      ),
    ),
  ].join(", ");
  const registerHost =
    event.source === "external" && event.registrationUrl ? hostOf(event.registrationUrl) : null;

  return (
    <li
      id={cardAnchor(event)}
      data-listing={mapEventId(event)}
      className="scroll-mt-14 border-b border-rule py-5 wrap-anywhere transition-colors duration-150 target:-mx-3 target:bg-accent target:px-3 focus-within:border-ink hover:border-ink active:border-ink"
    >
      <p className="text-sm font-semibold text-muted-foreground">
        {event.startTime && (
          <>
            <span className="text-foreground">{timeRange(event.startTime, event.endTime)}</span>{" "}
            <span aria-hidden="true">·</span>{" "}
          </>
        )}
        {event.source === "external" ? (event.discipline ?? event.activity) : event.activity}
      </p>
      <h4 className="mt-1 type-subhead">
        {event.source === "native" ? (
          <Link
            href={eventHref(
              event.slug,
              event.booking === "each_date" ? event.meetingId : undefined,
            )}
            className={titleLink}
          >
            {event.title}
          </Link>
        ) : (
          <OutboundLink href={event.url} className={titleLink}>
            {event.title}
          </OutboundLink>
        )}
      </h4>
      <p className="mt-2 text-sm text-muted-foreground">{where || "Location not listed"}</p>
      {event.ages && <p className="mt-0.5 text-sm text-muted-foreground">{event.ages}</p>}
      {event.source === "native" ? (
        <>
          <p className="mt-0.5 text-sm text-muted-foreground">Hosted by {event.organizer}</p>
          <p className="mt-3 text-sm font-semibold">{availability(event)}</p>
        </>
      ) : (
        <>
          {event.eligibility && event.eligibility !== event.ages && (
            <p className="mt-1 text-sm">{event.eligibility}</p>
          )}
          {event.day === null && event.scheduleText && (
            <p className="mt-3 text-sm">{event.scheduleText}</p>
          )}
          {/* Many listings rest on the same long policy sentence, so the row shows its start and
              opens to the full words and their source. The summary is 36px tall for a thumb; the
              margins take that padding back so the line sits where a plain one would. */}
          <details className="group mt-1 -mb-2 text-sm open:mb-0">
            <summary className="group/summary flex items-baseline gap-2 py-2">
              <span className="shrink-0 font-semibold text-green">
                {event.registrationRequired ? "Free with registration" : "Free"}
              </span>
              <span className="min-w-0 truncate text-muted-foreground transition-colors duration-150 group-open:hidden group-hover/summary:text-foreground group-active/summary:text-foreground">
                &ldquo;{event.quote}&rdquo;
              </span>
              <span className="hidden text-muted-foreground group-open:inline">
                in the source&rsquo;s words
              </span>
              <ChevronDownIcon
                className="ml-auto size-4 shrink-0 self-center text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180 group-hover/summary:text-foreground group-active/summary:text-foreground"
                aria-hidden="true"
              />
            </summary>
            <blockquote className="border-l-2 border-ink pl-3">
              &ldquo;{event.quote}&rdquo;{" "}
              <OutboundLink href={event.quoteUrl} className="text-xs link">
                Source
              </OutboundLink>
            </blockquote>
          </details>
          {event.registrationNotes && (
            <p className="mt-3 text-sm wrap-anywhere">{event.registrationNotes}</p>
          )}
          {event.registrationUrl && (
            <div className="mt-4">
              <OutboundLink
                href={event.registrationUrl}
                className={buttonVariants({ variant: "outline", size: "destination" })}
              >
                <span className="min-w-0 wrap-anywhere whitespace-normal">
                  Register{registerHost ? ` on ${registerHost}` : ""}
                </span>
                <span className="sr-only"> for {event.title}</span>
              </OutboundLink>
            </div>
          )}
        </>
      )}
    </li>
  );
}
