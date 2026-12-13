import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myOrganizations } from "@/server/events/organizers";

import { NewEventView } from "./new-event-view";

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
  return <NewEventView organizers={organizers} />;
}
