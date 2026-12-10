import type { Metadata } from "next";
import { Suspense } from "react";

import { nyToday } from "@/lib/dates";
import { registeredCalendar } from "@/lib/events/calendar";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myTickets } from "@/server/events/registrations";

import { TicketsFrame, TicketsView } from "./tickets-view";

export const metadata: Metadata = { title: "My events", robots: { index: false } };

export default function Page() {
  return (
    <TicketsFrame>
      <Suspense fallback={<p className="mt-8 sm:mt-10">Loading your events…</p>}>
        <TicketList />
      </Suspense>
    </TicketsFrame>
  );
}

async function TicketList() {
  const actor = await requireAccount("/tickets");
  const tickets = await load(myTickets(actor));
  const today = nyToday();
  return (
    <TicketsView tickets={tickets} months={registeredCalendar(tickets, today)} today={today} />
  );
}
