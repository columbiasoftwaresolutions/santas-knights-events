import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { roster } from "@/server/events/door";

import { toCsv } from "./csv";

export async function GET(
  _: Request,
  { params }: RouteContext<"/organize/door/[meetingId]/roster.csv">,
) {
  const { meetingId } = await params;
  const account = await requireAccount(`/organize/door/${meetingId}`);
  const entries = await load(roster(account, meetingId));
  const csv = toCsv([
    ["Name", "Email", "Status", "Walk-in", "Checked in"],
    ...entries.map((entry) => [
      entry.name,
      entry.email ?? "",
      entry.status,
      entry.walkIn ? "yes" : "no",
      entry.checkedIn ? "yes" : "no",
    ]),
  ]);
  // The mark at the start makes Excel read the file as UTF-8.
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="roster.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
