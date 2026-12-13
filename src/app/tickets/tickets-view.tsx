import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { CalendarMonth } from "@/lib/events/calendar";
import { timesAre } from "@/lib/events/display";
import type { Ticket } from "@/lib/events/schema";

import { CancelForm } from "./cancel-form";
import { RegisteredCalendar } from "./registered-calendar";
import { StatusLabel, TicketDetails } from "./ticket-details";

// The frame of My events, which shows before the tickets have loaded.
export function TicketsFrame({ children }: { children: ReactNode }) {
  return (
    <main className="shell flex-1 page-y">
      <h1 className="type-title">My events</h1>
      {children}
    </main>
  );
}

type Group = "On hold" | "Upcoming" | "Waitlisted" | "Past" | "Cancelled";

function group(ticket: Ticket): Group {
  if (ticket.status === "cancelled" || ticket.event.status === "cancelled") return "Cancelled";
  if (!ticket.meetings.some((meeting) => !meeting.cancelled && !meeting.ended)) return "Past";
  if (ticket.event.hidden) return "On hold";
  return ticket.status === "waitlisted" ? "Waitlisted" : "Upcoming";
}

// One ticket in a list. A live one leads to its ticket with a button; one that is over keeps a
// plain link. `zone` says whether the row names the clock its times use.
function TicketRow({ ticket, live, zone }: { ticket: Ticket; live: boolean; zone: boolean }) {
  return (
    <li className="py-4 sm:py-5">
      <h3 className="type-subhead">
        {ticket.event.hidden ? (
          ticket.event.title
        ) : (
          <Link
            href={`/e/${ticket.event.slug}`}
            className="-my-2 inline-block py-2 decoration-2 underline-offset-4 hover:underline active:underline"
          >
            {ticket.event.title}
          </Link>
        )}
      </h3>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className="font-semibold">{ticket.attendeeName}</span>
        <StatusLabel ticket={ticket} quiet={!live} />
      </p>
      <div className="mt-2">
        <TicketDetails ticket={ticket} zone={zone} />
      </div>
      <div className={live ? "mt-4 flex items-start gap-x-6" : "mt-1 flex items-start gap-x-6"}>
        <Link
          href={`/t/${ticket.code}`}
          prefetch={false}
          className={
            live ? buttonVariants({ variant: "outline" }) : "inline-block py-3 text-sm link"
          }
        >
          View ticket <span className="sr-only">for {ticket.attendeeName}</span>
        </Link>
        {ticket.canCancel && (
          <CancelForm registrationId={ticket.registrationId} attendee={ticket.attendeeName} />
        )}
      </div>
    </li>
  );
}

// A visitor's tickets. The ones still to come lead; the calendar sits beside them on a desktop
// and under them on a phone; what is over or cancelled is folded away below. `months` comes from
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
  if (!tickets.length) {
    return (
      <div className="mt-8 max-w-3xl border-t-2 border-ink pt-6 sm:mt-10">
        <p className="type-subhead">Nothing on your calendar yet.</p>
        <p className="mt-3 max-w-prose text-muted-foreground">
          RSVP to an event and your ticket shows up here, along with any waitlist you are on. Each
          ticket has a QR code to show at check-in.
        </p>
        <div className="mt-6">
          <Link href="/" className={buttonVariants()}>
            Find a free event
          </Link>
        </div>
      </div>
    );
  }

  const byGroup = Map.groupBy(tickets, group);
  // Tickets that all use one clock say so once, under the title, not on every row.
  const zones = new Set(tickets.map((ticket) => ticket.event.timezone));
  const sharedZone = zones.size === 1 ? tickets[0]?.event.timezone : undefined;
  const rows = (title: Group, live: boolean) =>
    byGroup
      .get(title)
      ?.map((ticket) => (
        <TicketRow key={ticket.registrationId} ticket={ticket} live={live} zone={!sharedZone} />
      ));

  const live = (["Upcoming", "Waitlisted", "On hold"] as const).filter((title) =>
    byGroup.has(title),
  );
  const over = (["Past", "Cancelled"] as const).filter((title) => byGroup.has(title));

  return (
    <>
      {sharedZone && <p className="mt-3 text-sm text-muted-foreground">{timesAre(sharedZone)}</p>}
      <div className="mt-8 grid events-grid gap-y-10 sm:mt-10 lg:gap-x-12 lg:gap-y-0">
        <div className="flex min-w-0 flex-col gap-10 sm:gap-12 lg:col-start-1">
          {live.map((title) => (
            <section
              key={title}
              aria-labelledby={`tickets-${title.replace(" ", "-")}`}
              className="border-t-2 border-ink pt-4"
            >
              <h2 id={`tickets-${title.replace(" ", "-")}`} className="type-heading">
                {title}
              </h2>
              <ul className="divide-y divide-rule">{rows(title, true)}</ul>
            </section>
          ))}
          {live.length === 0 && (
            <section aria-labelledby="tickets-Upcoming" className="border-t-2 border-ink pt-4">
              <h2 id="tickets-Upcoming" className="type-heading">
                Upcoming
              </h2>
              <p className="mt-3">Nothing coming up.</p>
              <div className="mt-4">
                <Link href="/" className={buttonVariants({ variant: "outline" })}>
                  Find a free event
                </Link>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <RegisteredCalendar months={months} today={today} />
        </aside>

        {over.length > 0 && (
          <div className="min-w-0 lg:col-start-1 lg:mt-12">
            {over.map((title) => (
              <details key={title} className="group/history border-t-2 border-ink">
                <summary className="flex items-baseline gap-3 py-4">
                  <h2 className="type-heading">{title}</h2>
                  <span className="text-muted-foreground">
                    {byGroup.get(title)?.length}
                    <span className="sr-only">
                      {byGroup.get(title)?.length === 1 ? " ticket" : " tickets"}
                    </span>
                  </span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className="ml-auto size-5 shrink-0 self-center transition-transform duration-200 ease-out group-open/history:rotate-180"
                  />
                </summary>
                <ul className="divide-y divide-rule border-t border-rule">{rows(title, false)}</ul>
              </details>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
