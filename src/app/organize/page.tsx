import type { Metadata } from "next";
import Link from "next/link";

import { longDate, STATUS_LABEL } from "@/components/organize/format";
import { Frame } from "@/components/organize/frame";
import { buttonVariants } from "@/components/ui/button";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myEvents } from "@/server/events/manage";

export const metadata: Metadata = { title: "Organize" };

export default function OrganizePage() {
  return (
    <Frame>
      <MyEvents />
    </Frame>
  );
}

async function MyEvents() {
  const account = await requireAccount("/organize");
  const events = await load(myEvents(account));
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
          <p className="font-heading text-xl font-bold">You have no events yet.</p>
          <p className="mt-2 text-muted-foreground">
            Create one to take sign-ups and check people in at the door.
          </p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-rule border-t-2 border-ink">
          {events.map((event) => (
            <li key={event.id} className="py-4">
              <p className="text-sm font-semibold text-muted-foreground">
                {STATUS_LABEL[event.status]} · {event.organizer}
              </p>
              <h2 className="mt-1 font-heading text-xl leading-tight font-bold">
                <Link
                  href={`/organize/events/${event.id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {event.title}
                </Link>
              </h2>
              <p className="mt-1 text-sm">
                {event.nextDay ? `Next: ${longDate(event.nextDay)}` : "No upcoming date"}
              </p>
              <p className="text-sm text-muted-foreground">
                {event.confirmed} confirmed, {event.waitlisted} waitlisted
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
