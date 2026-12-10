import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { currentAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myEvents } from "@/server/events/manage";

import { MyEventsView } from "./my-events-view";
import { OrganizePitch } from "./organize-pitch";

export const metadata: Metadata = { title: "Organize" };

export default function OrganizePage() {
  return (
    <Frame>
      <MyEvents />
    </Frame>
  );
}

// A visitor who is not signed in is told what organizing here is, not sent to a sign-in form.
// Events are read only for a signed-in account.
async function MyEvents() {
  const account = await currentAccount();
  if (!account) return <OrganizePitch signedIn={false} />;
  const events = await load(myEvents(account));
  return <MyEventsView events={events} />;
}
