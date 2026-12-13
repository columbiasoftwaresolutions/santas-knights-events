import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { encode } from "uqr";

import { load } from "@/server/db";
import { ticketByCode } from "@/server/events/registrations";

import { TicketFrame, TicketView } from "./ticket-view";

export const metadata: Metadata = {
  title: "Ticket",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function Page({ params }: PageProps<"/t/[code]">) {
  return (
    <TicketFrame>
      <Suspense fallback={<p>Loading ticket…</p>}>
        <TicketPage params={params} />
      </Suspense>
    </TicketFrame>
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
    ticket.status === "confirmed" &&
    !ticket.event.hidden &&
    ticket.event.status !== "cancelled" &&
    host
      ? encode(new URL(`/check-in/${ticket.code}`, `${proto}://${host}`).href, { border: 4 })
      : null;

  return <TicketView ticket={ticket} qr={qr} />;
}
