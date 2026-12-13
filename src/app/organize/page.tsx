import { Effect } from "effect";
import type { Metadata } from "next";
import Link from "next/link";

import { Frame } from "@/components/organize/frame";
import { currentAccount } from "@/server/auth";
import { load } from "@/server/db";
import { myEvents } from "@/server/events/manage";
import { isStaff } from "@/server/events/staff";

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
  const { events, staff } = await load(
    Effect.all({ events: myEvents(account), staff: isStaff(account) }),
  );
  return (
    <>
      {staff && (
        <Link href="/staff" className="-mt-2 mb-3 inline-block py-2 text-sm link">
          Review hosts
        </Link>
      )}
      <MyEventsView events={events} />
    </>
  );
}
