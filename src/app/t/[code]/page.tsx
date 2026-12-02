import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { encode } from "uqr";

import { TicketDetails, TicketStatus } from "@/app/tickets/ticket-details";
import { load } from "@/server/db";
import { ticketByCode } from "@/server/events/registrations";

export const metadata: Metadata = {
  title: "Event ticket",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function Page({ params }: PageProps<"/t/[code]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
      <Suspense fallback={<p>Loading ticket…</p>}>
        <TicketPage params={params} />
      </Suspense>
    </main>
  );
}

async function TicketPage({ params }: { params: PageProps<"/t/[code]">["params"] }) {
  await connection();
  const { code } = await params;
  const request = await headers();
  const ticket = await load(ticketByCode(code));
  const host = request.get("host");
  const proto =
    request.get("x-forwarded-proto")?.split(",")[0]?.trim() === "http" ? "http" : "https";
  const qr =
    ticket.status === "confirmed" && ticket.event.status !== "cancelled" && host
      ? encode(new URL(`/check-in/${ticket.code}`, `${proto}://${host}`).href, { border: 4 })
      : null;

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
