import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { hostsToReview } from "@/server/events/staff";

import { HostsView } from "./hosts-view";

export const metadata: Metadata = { title: "Review hosts", robots: { index: false } };

export default function StaffPage() {
  return (
    <Frame>
      <Hosts />
    </Frame>
  );
}

// Anyone who is not staff sees the not-found page.
async function Hosts() {
  const account = await requireAccount("/staff");
  return <HostsView hosts={await load(hostsToReview(account))} />;
}
