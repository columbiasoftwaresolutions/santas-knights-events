import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { NewEventForm } from "@/components/organize/new-event-form";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myOrganizations } from "@/server/events/organizers";

export const metadata: Metadata = { title: "New event" };

export default function NewEventPage() {
  return (
    <Frame>
      <NewEvent />
    </Frame>
  );
}

async function NewEvent() {
  const account = await requireAccount("/organize/new");
  const organizers = await load(myOrganizations(account));
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">New event</h1>
      <div className="mt-8">
        <NewEventForm organizers={organizers} />
      </div>
    </>
  );
}
