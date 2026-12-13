import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

// New accounts can start a draft immediately. Returning hosts see their events.
const NEXT = encodeURIComponent("/organize/new");

// Each row is something an organizer can already do here.
const WHAT_YOU_GET = [
  {
    term: "Post the dates",
    detail:
      "One date, a weekly series, or a course where one RSVP covers every date. Save it as a draft until you are ready.",
  },
  {
    term: "Cap the spots",
    detail:
      "Set a limit or leave it open. When a date fills, a waitlist starts, and the next person moves up when someone cancels.",
  },
  {
    term: "Run the door",
    detail:
      "Everyone with a confirmed spot gets a ticket with a QR code. Scan it, or check names off the list on your phone, and add walk-ins by name.",
  },
  {
    term: "Keep the list",
    detail: "Download each date’s roster as a CSV.",
  },
];

// What /organize says to someone who has no events to manage: a visitor who is not signed in, or
// an account before its first event.
export function OrganizePitch({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <h1 className="type-title">Teach a free class in NYC</h1>
      <p className="mt-4 type-prose">
        Share your skills with kids, teens or adults in your neighborhood. Tell families who can
        join, where to meet and what to bring. Martial arts and other free activities are welcome.
      </p>
      <div className="mt-8 flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
        {signedIn ? (
          <Link href="/organize/new" className={buttonVariants()}>
            List your first event
          </Link>
        ) : (
          <>
            <Link href="/sign-in?next=%2Forganize" className={buttonVariants()}>
              Sign in to manage events
            </Link>
            <Link href={`/sign-up?next=${NEXT}`} className="self-start py-2 link sm:self-auto">
              Create an account
            </Link>
          </>
        )}
      </div>
      <dl className="mt-10 border-t-2 border-ink sm:mt-12">
        {WHAT_YOU_GET.map(({ term, detail }) => (
          <div key={term} className="grid gap-1 border-b border-rule py-5 sm:grid-cols-3 sm:gap-8">
            <dt className="type-subhead">{term}</dt>
            <dd className="text-muted-foreground sm:col-span-2">{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-muted-foreground">
        Santa&rsquo;s Knights checks every new host before their first event goes public. Events
        here must be free to attend. There is no way to charge, and we take no payments.
      </p>
    </>
  );
}
