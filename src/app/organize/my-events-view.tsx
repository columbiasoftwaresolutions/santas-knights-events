import Link from "next/link";

import { longDate, STATUS_LABEL, STATUS_VARIANT } from "@/components/organize/format";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { OrganizerEvent } from "@/lib/events/schema";

// The events an organizer runs, with the next date and the head count of each.
export function MyEventsView({ events }: { events: OrganizerEvent[] }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-4xl sm:text-5xl">Your events</h1>
        <Link href="/organize/new" className={buttonVariants()}>
          New event
        </Link>
      </div>
      {events.length === 0 ? (
        <div className="mt-8 border-t-2 border-ink py-8">
          <p className="font-heading text-xl font-bold">No events yet.</p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-rule border-t-2 border-ink">
          {events.map((event) => (
            <li key={event.id} className="py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="font-heading text-xl leading-tight font-bold">
                  <Link
                    href={`/organize/events/${event.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {event.title}
                  </Link>
                </h2>
                <Badge variant={STATUS_VARIANT[event.status]}>{STATUS_LABEL[event.status]}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {event.nextDay ? longDate(event.nextDay) : "No upcoming date"} · {event.confirmed}{" "}
                going
                {event.waitlisted > 0 && `, ${event.waitlisted} waiting`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
