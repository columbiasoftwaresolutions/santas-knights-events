import Link from "next/link";
import type { ReactNode } from "react";

import type { CalendarMonth } from "@/lib/events/calendar";
import type { Ticket } from "@/lib/events/schema";

import { CancelForm } from "./cancel-form";
import { RegisteredCalendar } from "./registered-calendar";
import { TicketDetails, TicketStatus } from "./ticket-details";

// The frame of My events, which shows before the sign-ups have loaded.
export function TicketsFrame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5 py-10">
      <h1 className="display text-4xl sm:text-6xl">My events</h1>
      {children}
    </main>
  );
}

type Group = "Upcoming" | "Waitlisted" | "Past" | "Cancelled";

function group(ticket: Ticket): Group {
  if (ticket.status === "cancelled" || ticket.event.status === "cancelled") return "Cancelled";
  if (!ticket.meetings.some((meeting) => !meeting.cancelled && !meeting.started)) return "Past";
  return ticket.status === "waitlisted" ? "Waitlisted" : "Upcoming";
}

// A visitor's sign-ups: the calendar, then a list per group. `months` comes from
// `registeredCalendar`, and `today` is the New York date.
export function TicketsView({
  tickets,
  months,
  today,
}: {
  tickets: Ticket[];
  months: CalendarMonth[];
  today: string;
}) {
  const byGroup = Map.groupBy(tickets, group);

  if (!tickets.length) {
    return (
      <p>
        You have not signed up for any events yet.{" "}
        <Link href="/" className="font-semibold text-primary underline underline-offset-4">
          Browse events
        </Link>
      </p>
    );
  }

  const groups: Group[] = ["Upcoming", "Waitlisted", "Past", "Cancelled"];
  const lists = groups.map((title) => {
    const rows = byGroup.get(title);
    if (!rows) return null;

    return (
      <section key={title} className="space-y-3 border-t-2 border-ink pt-4">
        <h2 className="font-heading text-xl font-bold">{title}</h2>
        <ul className="space-y-3">
          {rows.map((ticket) => (
            <li key={ticket.registrationId} className="space-y-2 border border-border bg-card p-4">
              <h3 className="font-heading text-lg font-bold">
                <Link
                  href={`/e/${ticket.event.slug}`}
                  className="hover:text-primary hover:underline"
                >
                  {ticket.event.title}
                </Link>
              </h3>
              <p className="font-semibold">
                {ticket.attendeeName} · <TicketStatus ticket={ticket} />
              </p>
              <TicketDetails ticket={ticket} />
              <Link
                href={`/t/${ticket.code}`}
                prefetch={false}
                className="inline-block text-sm font-semibold text-primary underline underline-offset-4"
              >
                View ticket <span className="sr-only">for {ticket.attendeeName}</span>
              </Link>
              {ticket.canCancel && (
                <CancelForm registrationId={ticket.registrationId} attendee={ticket.attendeeName} />
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  });
  return (
    <>
      <RegisteredCalendar months={months} today={today} />
      {lists}
    </>
  );
}
