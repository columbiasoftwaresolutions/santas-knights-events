import Link from "next/link";
import type { ReactNode } from "react";
import type { QrCodeGenerateResult } from "uqr";

import { StatusLabel, TicketDates } from "@/app/tickets/ticket-details";
import { OutboundLink } from "@/components/outbound-link";
import { timesAre } from "@/lib/events/display";
import type { Ticket } from "@/lib/events/schema";

// The frame of the ticket page, which shows before the ticket has loaded.
export function TicketFrame({ children }: { children: ReactNode }) {
  return <main className="shell flex-1 page-y">{children}</main>;
}

// One line of the ticket: a small caption, then the fact.
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-rule py-3">
      <dt className="type-label text-muted-foreground">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

// One ticket, built like a paper one: the status, the event and who it is for, then the check-in
// code between two tear lines, then when and where. The code comes before the details so it is on
// the first screen of a phone at the door. `qr` is the code, or null when the ticket has no spot
// to check in to; then there is no code.
export function TicketView({ ticket, qr }: { ticket: Ticket; qr: QrCodeGenerateResult | null }) {
  const { event } = ticket;
  const waiting = ticket.status === "waitlisted" && !event.hidden && event.status !== "cancelled";

  return (
    <article className="max-w-md border-2 border-ink bg-card">
      <div className="p-5 sm:p-8">
        <p>
          <StatusLabel ticket={ticket} />
        </p>
        <h1 className="mt-2 type-title">{event.title}</h1>
        <p className="mt-5 type-label text-muted-foreground">Name</p>
        <p className="mt-1 type-subhead">{ticket.attendeeName}</p>
      </div>
      {event.hidden && ticket.status !== "cancelled" && (
        <p className="border-t-2 border-dashed border-ink p-5 sm:px-8">
          This event is on hold. Please wait for it to reopen before you travel.
        </p>
      )}
      {qr && (
        <figure className="border-t-2 border-dashed border-ink p-5 sm:p-8">
          <svg
            aria-labelledby="check-in-qr-title"
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            className="mx-auto aspect-square w-full max-w-72"
            shapeRendering="crispEdges"
          >
            <title id="check-in-qr-title">Check-in QR code</title>
            <rect width={qr.size} height={qr.size} fill="var(--qr-background)" />
            <path
              fill="var(--qr-foreground)"
              d={qr.data
                .map((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")).join(""))
                .join("")}
            />
          </svg>
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            Show this code to the organizer at check-in.
          </figcaption>
        </figure>
      )}
      {!qr && waiting && (
        <p className="border-t-2 border-dashed border-ink p-5 text-sm text-muted-foreground sm:px-8">
          No check-in code yet. If a spot opens, this ticket is confirmed and its code shows here.
        </p>
      )}
      <div className="border-t-2 border-dashed border-ink px-5 pb-5 sm:px-8 sm:pb-8">
        <dl>
          <Row label="When">
            <TicketDates ticket={ticket} />
            <p className="mt-1 text-sm text-muted-foreground">{timesAre(event.timezone)}</p>
          </Row>
          {!event.hidden && (
            <Row label="Where">
              <p className="font-semibold">{event.venue}</p>
              {event.address && <p>{event.address}</p>}
              <p className="mt-1 text-sm">
                <OutboundLink
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    [event.venue, event.address, "NY"].filter(Boolean).join(", "),
                  )}`}
                  className="-my-2 inline-block py-2 link"
                >
                  Directions
                </OutboundLink>
              </p>
            </Row>
          )}
          <Row label="Host">
            <p>{event.organizer}</p>
          </Row>
        </dl>
        {!event.hidden && (
          <p className="mt-4 text-sm">
            <Link href={`/e/${event.slug}`} className="-my-2 inline-block py-2 link">
              View event
            </Link>
          </p>
        )}
      </div>
    </article>
  );
}
