import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { manageEvent } from "@/server/events/manage";

import { EditEventView } from "./edit-event-view";

export const metadata: Metadata = { title: "Edit event" };

export default function EditEventPage(props: PageProps<"/organize/events/[id]/edit">) {
  return (
    <Frame>
      <EditEvent {...props} />
    </Frame>
  );
}

async function EditEvent({ params }: PageProps<"/organize/events/[id]/edit">) {
  const { id } = await params;
  const account = await requireAccount(`/organize/events/${id}/edit`);
  const event = await load(manageEvent(account, id));
  return <EditEventView id={id} event={event} />;
}
