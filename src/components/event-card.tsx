import { ChevronDownIcon, MapPinIcon, UsersIcon } from "lucide-react";
import Link from "next/link";

import type { DirectoryEvent } from "@/lib/events/directory";
import { availability, timeRange } from "@/lib/events/display";
import { cardAnchor, mapEventId } from "@/lib/events/map";

import { OutboundLink } from "./outbound-link";
import { buttonVariants } from "./ui/button";

export function EventCard({ event }: { event: DirectoryEvent }) {
  const where = [event.venue, event.borough ?? event.city].filter(Boolean).join(", ");

  return (
    <li
      id={cardAnchor(event)}
      data-listing={mapEventId(event)}
      className="scroll-mt-14 border border-border bg-card p-4 target:border-primary hover:border-rule sm:p-5"
    >
      <p className="text-sm font-semibold text-muted-foreground">
        {event.startTime && (
          <>
            {timeRange(event.startTime, event.endTime)} <span aria-hidden="true">·</span>{" "}
          </>
        )}
        {event.activity}
      </p>
      <h4 className="mt-1 font-heading text-xl leading-tight font-bold">
        {event.source === "native" ? (
          <Link href={`/e/${event.slug}`} className="hover:text-primary hover:underline">
            {event.title}
          </Link>
        ) : (
          <OutboundLink
            href={event.url}
            className="no-underline hover:text-primary hover:underline"
          >
            {event.title}
          </OutboundLink>
        )}
      </h4>
      <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
        <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {where || "Location not listed"}
      </p>

      {event.ages && (
        <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">
          <UsersIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {event.ages}
        </p>
      )}
      {event.source === "native" ? (
        <>
          <p className="mt-2 text-sm text-muted-foreground">Hosted by {event.organizer}</p>
          <p className="mt-2 text-sm font-semibold">{availability(event)}</p>
        </>
      ) : (
        <>
          {event.day === null && event.scheduleText && (
            <p className="mt-3 text-sm">{event.scheduleText}</p>
          )}
          {/* Many listings rest on the same long policy sentence, so the card shows its start and
              opens to the full words and their source. */}
          <details className="group mt-3 text-sm">
            <summary className="flex cursor-pointer items-baseline gap-2 marker:content-none">
              <span className="font-semibold text-primary">Free</span>
              <span className="min-w-0 truncate text-muted-foreground group-open:hidden">
                &ldquo;{event.quote}&rdquo;
              </span>
              <span className="hidden text-muted-foreground group-open:inline">
                in the source&rsquo;s words
              </span>
              <ChevronDownIcon
                className="ml-auto size-4 shrink-0 self-center text-muted-foreground group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <blockquote className="mt-2 border-l-2 border-primary pl-3 text-foreground/85">
              &ldquo;{event.quote}&rdquo;{" "}
              <OutboundLink href={event.quoteUrl} className="text-xs text-muted-foreground">
                Source
              </OutboundLink>
            </blockquote>
          </details>
          {event.registrationUrl && (
            <div className="mt-4">
              <OutboundLink
                href={event.registrationUrl}
                className={buttonVariants() + " no-underline"}
              >
                Register <span className="sr-only">for {event.title}</span>
              </OutboundLink>
            </div>
          )}
        </>
      )}
    </li>
  );
}
