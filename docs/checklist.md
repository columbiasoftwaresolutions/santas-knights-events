# Feature checklist

Updated 2026-12-02. What the site does today and what is left, measured against event sites people
already know (Luma, Partiful, ClassPass). Tick an item when it ships to production. Each section is
roughly in the order to build it; "Needs" names what must exist first.

Live: https://santas-knights-events-nine.vercel.app

## Screens

Visitors: directory `/`, event page `/e/[slug]`, sign in, sign up, my tickets `/tickets`, ticket
`/t/[code]`, error and not-found pages.

Organizers: your events `/organize`, new event `/organize/new`, manage event
`/organize/events/[id]`, edit details `/organize/events/[id]/edit`, door
`/organize/door/[meetingId]`, scanned ticket `/check-in/[code]`.

## Accounts

- [x] Email and password sign-up and sign-in
- [ ] Email confirmation on sign-up. Needs: email sending
- [ ] Password reset. Needs: email sending
- [ ] Deal with accounts made before confirmation existed: verify or delete them. Must happen before
      any of the sign-in methods below, or someone who registered a stranger's address keeps access
      after the owner arrives (see the note in `src/server/auth-actions.ts`)
- [ ] Sign in with Google. Free through Supabase; needs a Google Cloud OAuth client
- [ ] Sign in with Apple. Needs an Apple Developer account (paid, yearly) and a Services ID
- [ ] Sign in with an email link. Needs: email sending
- [ ] Phone sign-in. Needs an SMS provider (paid per message)
- [ ] Profile: name, change email, delete account

## Messages

- [ ] Email sending (Supabase SMTP with a provider such as Resend). Needs approval for a new service.
      Unblocks most of this list
- [ ] Sign-up confirmation with the ticket link
- [ ] Reminder before each date
- [ ] Notice when someone moves off the waitlist
- [ ] Notice when a date or the whole event is cancelled or moved
- [ ] Organizer message to everyone signed up for an event or a date

## Finding events

- [x] Directory of imported and organizer events in one list
- [x] Seven-day strip
- [x] Filters: search, borough, activity, day
- [x] Map, with a per-borough count for listings without an exact place
- [x] Imported listings show the source's own words on why they are free
- [ ] Age filter
- [ ] Time-of-day filter
- [ ] Near me (distance from the visitor)
- [ ] Pages for imported listings (cards link out to the source today)
- [ ] Save an event
- [ ] Follow a host and see their new events
- [ ] Reviews or ratings

## Event page and signing up

- [x] Event page: title, host, activity, dates, location with directions, about, ages, what to bring
- [x] RSVP, with several names on one sign-up (like plus-ones)
- [x] Spot limits
- [x] Waitlist with automatic promotion
- [x] Repeating events: people pick dates, or one sign-up for a whole course
- [x] Cancel a sign-up
- [ ] Add to calendar (an `.ics` download; no outside service)
- [ ] Share button
- [ ] Link preview image for shared links (the title already shows)
- [ ] Cover image upload (Supabase Storage)
- [ ] Waiver or custom questions at sign-up
- [ ] Show how many are going
- [ ] Organizer approves each sign-up
- [ ] "Maybe" and "can't go" replies
- [ ] Guest list, comments, photos, polls
- [ ] Cancellation cutoff before a date
- [ ] Missing events answer 404, not 200 (the page already says "not found")
- [ ] Payments. Out of scope: every event is free

## Tickets and the door

- [x] Ticket page with a QR code
- [x] My tickets
- [x] Check-in from the door list
- [x] Check-in by scanning a ticket with a phone camera
- [x] Walk-ins
- [x] Roster download (CSV)
- [ ] Apple Wallet and Google Wallet passes

## Organizer tools

- [x] Create a host and an event
- [x] Draft, publish, cancel
- [x] Edit details; a new address gets a map point
- [x] Add, move and cancel single dates
- [x] Change spots
- [x] Your events, with status and going and waiting counts
- [ ] Add teammates (switched off). Needs: email confirmation
- [ ] Copy an event
- [ ] Page views and sign-up rate
- [ ] Attendance history across dates and events
- [ ] Embed events on another site (the Santa's Knights Wix site)

## Imported data

- [x] Four sources on a schedule: hand-picked, NYC Parks events, NYC Aging centers, Parks
      recreation centers
- [x] A free listing needs a quote from the source
- [ ] Real dates, ages and venues for the Santa's Knights entries (from the partners)
- [ ] Drop sessions that disappear from a source, only after a complete successful import
- [ ] Tell "every date cancelled" apart from "no dates yet"
- [ ] Page through reads, so the 2,000-listing cap cannot drop records silently
- [ ] Find new sources (AI-assisted discovery). Needs a provider and budget decision

## Operations

- [x] Deployed on Vercel with the Supabase database
- [x] Import endpoint refuses calls without the secret
- [ ] Pull request into `main`, so GitHub's checks run on this work
- [ ] Someone owns failed imports and hides listings that ended
- [ ] Admin page: import runs, hide or restore a listing or event
- [ ] Rewrite `docs/next-steps.md` (last updated 2026-11-11; predates the organizer side)
- [ ] Translations
