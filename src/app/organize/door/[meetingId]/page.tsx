import { Effect } from "effect";
import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { roster } from "@/server/events/door";
import { manageEvent } from "@/server/events/manage";

import { DoorView } from "./door-view";

export const metadata: Metadata = { title: "Door" };

export default function DoorPage(props: PageProps<"/organize/door/[meetingId]">) {
  return (
    <Frame>
      <Door {...props} />
    </Frame>
  );
}

async function Door({ params, searchParams }: PageProps<"/organize/door/[meetingId]">) {
  const { meetingId } = await params;
  const { event: eventId } = await searchParams;
  const path = `/organize/door/${meetingId}`;
  const returnTo = typeof eventId === "string" ? `${path}?event=${eventId}` : path;
  const account = await requireAccount(returnTo);
  // The roster checks membership. The link from the event names it, for the heading only.
  const { entries, event } = await load(
    Effect.gen(function* () {
      const list = yield* roster(account, meetingId);
      const found = typeof eventId === "string" ? yield* manageEvent(account, eventId) : undefined;
      return { entries: list, event: found };
    }),
  );
  return (
    <DoorView
      meetingId={meetingId}
      path={path}
      returnTo={returnTo}
      entries={entries}
      event={event}
    />
  );
}
