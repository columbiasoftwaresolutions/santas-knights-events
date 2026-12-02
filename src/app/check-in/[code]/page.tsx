import { Effect } from "effect";
import type { Metadata } from "next";
import Link from "next/link";

import { checkInAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { longDate, timeRange } from "@/components/organize/format";
import { Frame } from "@/components/organize/frame";
import { nyToday } from "@/lib/dates";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { findForCheckIn, roster } from "@/server/events/door";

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
  const { date: chosen } = await searchParams;
  const path = `/check-in/${code}`;
  const account = await requireAccount(path);
  const { ticket, dates, date, checkedIn } = await load(
    Effect.gen(function* () {
      const found = yield* findForCheckIn(account, code);
      const live = found.meetings.filter((meeting) => !meeting.cancelled);
      const today = nyToday();
      // The chosen date, or today's, or the next one, or the last one.
      const shown =
        live.find((meeting) => meeting.id === chosen) ??
        live.find((meeting) => meeting.day >= today) ??
        live.at(-1);
      const people = shown ? yield* roster(account, shown.id) : [];
      const here = people.find((person) => person.registrationId === found.entry.registrationId);
      return { ticket: found, dates: live, date: shown, checkedIn: here?.checkedIn ?? false };
    }),
  );
  const { entry } = ticket;

  return (
    <>
      <p className="text-sm font-semibold text-muted-foreground">{ticket.title}</p>
      <h1 className="display mt-1 text-4xl sm:text-5xl">{entry.name}</h1>
      {date ? (
        <p className="mt-3 font-heading text-lg font-bold">
          {longDate(date.day)}, {timeRange(date)}
        </p>
      ) : (
        <p className="mt-3 font-semibold">Every date is cancelled.</p>
      )}
      {date && date.day !== nyToday() && <p className="mt-1 font-semibold">This is not today.</p>}
      {entry.status === "waitlisted" ? (
        <p className="mt-4 font-semibold">On the waitlist, so there is no seat to check in to.</p>
      ) : (
        date && (
          <div className="mt-6 flex flex-col gap-3">
            {checkedIn && <p className="font-semibold text-green">Checked in</p>}
            <ActionForm
              action={checkInAction.bind(null, path, entry.registrationId, date.id, !checkedIn)}
              submit={checkedIn ? "Undo check-in" : "Check in"}
              variant={checkedIn ? "outline" : "default"}
            />
          </div>
        )
      )}
      {date && dates.length > 1 && (
        <section className="mt-10">
          <h2 className="border-b-2 border-ink pb-2 font-heading text-xl font-bold">Other dates</h2>
          <ul className="divide-y divide-rule border-b border-rule">
            {dates
              .filter((other) => other.id !== date.id)
              .map((other) => (
                <li key={other.id} className="py-3 text-sm">
                  <Link
                    href={`${path}?date=${other.id}`}
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    {longDate(other.day)}, {timeRange(other)}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}
