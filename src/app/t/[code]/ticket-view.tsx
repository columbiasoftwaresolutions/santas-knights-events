import Link from "next/link";
import type { ReactNode } from "react";
import type { QrCodeGenerateResult } from "uqr";

import { TicketDetails, TicketStatus } from "@/app/tickets/ticket-details";
import type { Ticket } from "@/lib/events/schema";

// The frame of the ticket page, which shows before the ticket has loaded.
export function TicketFrame({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">{children}</main>;
}

// One ticket. `qr` is the check-in code, or null when the ticket has no seat to check in to.
export function TicketView({ ticket, qr }: { ticket: Ticket; qr: QrCodeGenerateResult | null }) {
  return (
    <article className="space-y-4 border border-border bg-card p-5 sm:p-8">
      <h1 className="display text-4xl sm:text-5xl">{ticket.event.title}</h1>
      <p className="font-semibold">
        {ticket.attendeeName} · <TicketStatus ticket={ticket} />
      </p>
      <TicketDetails ticket={ticket} />
      {qr && (
        <figure className="space-y-2">
          <svg
            aria-labelledby="check-in-qr-title"
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            className="size-52"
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
          <figcaption className="text-sm text-muted-foreground">
            Show this code to the organizer at check-in.
          </figcaption>
        </figure>
      )}
      <Link
        href={`/e/${ticket.event.slug}`}
        className="inline-block text-sm font-semibold text-primary underline underline-offset-4"
      >
        View event
      </Link>
    </article>
  );
}
