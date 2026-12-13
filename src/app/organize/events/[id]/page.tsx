import { Effect } from "effect";
import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { manageEvent } from "@/server/events/manage";
import { listMembers } from "@/server/events/organizers";

import { ManageEventView } from "./manage-event-view";

export const metadata: Metadata = { title: "Manage event" };

export default function ManageEventPage(props: PageProps<"/organize/events/[id]">) {
  return (
    <Frame>
      <ManageEvent {...props} />
    </Frame>
  );
}

async function ManageEvent({ params }: PageProps<"/organize/events/[id]">) {
  const { id } = await params;
  const account = await requireAccount(`/organize/events/${id}`);
  const { event, members } = await load(
    Effect.gen(function* () {
      const found = yield* manageEvent(account, id);
      return { event: found, members: yield* listMembers(account, found.organizationId) };
    }),
  );
  return <ManageEventView id={id} event={event} members={members} />;
}
