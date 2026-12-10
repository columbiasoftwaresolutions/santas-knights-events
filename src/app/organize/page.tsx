import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myEvents } from "@/server/events/manage";

import { MyEventsView } from "./my-events-view";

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
  return <MyEventsView events={events} />;
}
