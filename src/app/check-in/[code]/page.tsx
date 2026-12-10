import { Effect } from "effect";
import type { Metadata } from "next";

import { Frame } from "@/components/organize/frame";
import { nyToday } from "@/lib/dates";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { findForCheckIn, roster } from "@/server/events/door";

import { CheckInView } from "./check-in-view";

export const metadata: Metadata = { title: "Check in" };

type Props = PageProps<"/check-in/[code]">;

// Opened by a phone camera that scanned a ticket.
export default function CheckInPage(props: Props) {
  return (
    <Frame>
      <CheckIn {...props} />
    </Frame>
  );
}

async function CheckIn({ params, searchParams }: Props) {
  const { code } = await params;
  const { date: picked } = await searchParams;
  const chosen = typeof picked === "string" ? picked : undefined;
  const path = `/check-in/${code}`;
  // Sign-in returns here with the same date, so attendance lands on the date that was picked.
  const here = chosen ? `${path}?date=${encodeURIComponent(chosen)}` : path;
  const account = await requireAccount(here);
  const { ticket, dates, date, checkedIn } = await load(
    Effect.gen(function* () {
      const found = yield* findForCheckIn(account, code);
      const live = found.meetings.filter((meeting) => !meeting.cancelled);
      const today = nyToday();
      // The chosen date, or else today's, the next one or the last one. A chosen date that is no
      // longer live is not swapped for another: the organizer picks again.
      const shown = chosen
        ? live.find((meeting) => meeting.id === chosen)
        : (live.find((meeting) => meeting.day >= today) ?? live.at(-1));
      const people = shown ? yield* roster(account, shown.id) : [];
      const own = people.find((person) => person.registrationId === found.entry.registrationId);
      return { ticket: found, dates: live, date: shown, checkedIn: own?.checkedIn ?? false };
    }),
  );

  return (
    <CheckInView
      path={path}
      here={here}
      chosen={chosen}
      ticket={ticket}
      dates={dates}
      date={date}
      checkedIn={checkedIn}
    />
  );
}
