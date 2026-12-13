import Link from "next/link";

import { longDate, STATUS_LABEL, STATUS_VARIANT } from "@/components/organize/format";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { OrganizerEvent } from "@/lib/events/schema";

import { OrganizePitch } from "./organize-pitch";

// The events an organizer runs, with the next date and the head count of each. Before the first
// event there is nothing to list, so the page says what listing one gets you.
export function MyEventsView({ events }: { events: OrganizerEvent[] }) {
  if (events.length === 0) return <OrganizePitch signedIn />;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="type-title">Events you organize</h1>
        <Link href="/organize/new" className={buttonVariants()}>
          New event
        </Link>
      </div>
      <ul className="mt-8 divide-y divide-rule border-t-2 border-ink sm:mt-10">
        {events.map((event) => (
          <li key={event.id} className="py-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="type-subhead">
                <Link
                  href={`/organize/events/${event.id}`}
                  className="-my-2 inline-block py-2 decoration-2 underline-offset-4 hover:underline active:underline"
                >
                  {event.title}
                </Link>
              </h2>
              {event.hidden && <Badge variant="destructive">Offline</Badge>}
              {(!event.hidden || event.status !== "published") && (
                <Badge variant={STATUS_VARIANT[event.status]}>{STATUS_LABEL[event.status]}</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">
                {event.nextDay ? longDate(event.nextDay) : "No upcoming date"}
              </span>{" "}
              · {event.confirmed} confirmed
              {event.waitlisted > 0 && `, ${event.waitlisted} waitlisted`}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
