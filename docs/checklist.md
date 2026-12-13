# Checklist

Free fitness events in New York City: a directory anyone can browse, and sign-ups and check-in for
the groups that run them. Tick an item when it is live. "Needs" names what has to come first.

## Screens

Visitors: directory `/`, event page `/e/[slug]`, sign in, sign up, my tickets `/tickets`, ticket
`/t/[code]`, error and not-found pages.

Organizers: your events `/organize`, new event `/organize/new`, manage event
`/organize/events/[id]`, edit details `/organize/events/[id]/edit`, door
`/organize/door/[meetingId]`, scanned ticket `/check-in/[code]`.

Staff: review hosts `/staff`.

## Accounts

- [x] Email and password sign-up and sign-in
- [ ] Email confirmation on sign-up. Needs: email sending
- [ ] Password reset. Needs: email sending
- [ ] Verify or delete the accounts made before confirmation existed. Must happen before any sign-in
      method below, or someone who registered a stranger's address keeps access after the owner
      arrives (see the note in `src/server/auth-actions.ts`)
- [ ] Sign in with Google. Free through Supabase; needs a Google Cloud OAuth client
- [ ] Sign in with Apple. Needs an Apple Developer account (paid, yearly)
- [ ] Sign in with an email link. Needs: email sending
- [ ] Profile: name, change email, delete account

## Messages

- [ ] Email sending (Supabase SMTP with a provider such as Resend). Needs approval for a new service
- [ ] Sign-up confirmation with the ticket link
- [ ] Reminder before each date
- [ ] Notice when someone moves off the waitlist
- [ ] Notice when a date or the whole event is cancelled or moved, including same-day weather calls
- [ ] Organizer message to everyone signed up for an event or a date

## Trust and safety

Anyone can draft an event, but a new host's events stay private until staff approve the host.

- [x] Approve a new host before their first event shows publicly
- [x] Suspend a host or hide one event. Tickets then show as cancelled and the sign-up list closes
- [ ] Tell staff when a host is waiting. Needs: email sending
- [ ] Waiver and emergency contact at sign-up, with parent or guardian consent for minors
- [ ] Enforce an age range when an event sets one
- [x] "Report this event" on organizer events (opens an email to Santa's Knights)
- [ ] The same on imported listings
- [ ] Hide or restore an imported listing from the staff page

## Finding events

- [x] Directory of imported and organizer events in one list
- [x] Seven-day strip
- [x] Filters: search, borough, activity, day
- [x] Map, with a per-borough count for listings without an exact place
- [x] Imported listings show the source's own words on why they are free
- [ ] Age filter (kids, teens, adults, older adults)
- [x] Time-of-day filter
- [ ] Near me
- [ ] Accessibility details: step-free access, women-only, beginner-friendly
- [ ] Pages for imported listings (cards link out to the source today)
- [ ] Spanish and Chinese, then other languages common in the city
- [ ] Save an event

## Event page and signing up

- [x] Event page: title, host, activity, dates, location with directions, about, ages, what to bring
- [x] RSVP, with several names on one sign-up (a parent signing up kids)
- [x] Spot limits
- [x] Waitlist with automatic promotion
- [x] Repeating events: people pick dates, or one sign-up for a whole course
- [x] Cancel a sign-up
- [ ] Add to calendar (an `.ics` download; no outside service)
- [ ] Share button
- [ ] Link preview image for shared links (the title already shows)
- [ ] Cover image upload (Supabase Storage)
- [ ] Show how many are going
- [ ] Missing events answer 404, not 200 (the page already says "not found")

## Tickets and the door

- [x] Ticket page with a QR code
- [x] My tickets
- [x] Check-in from the door list
- [x] Check-in by scanning a ticket with a phone camera
- [x] Walk-ins
- [x] Roster download (CSV)
- [ ] Release no-show spots to the waitlist once a date starts

## Organizer tools

- [x] Create a host and an event
- [x] Draft, publish, cancel
- [x] Edit details; a new address gets a map point
- [x] Add, move and cancel single dates
- [x] Change spots
- [x] Your events, with status and going and waiting counts
- [ ] Add teammates (switched off). Needs: email confirmation
- [ ] Copy an event
- [ ] Attendance report across dates and events, for funders and grant reports
- [ ] Embed events on the Santa's Knights Wix site

## Imported data

- [x] Four sources on a schedule: hand-picked, NYC Parks events, NYC Aging centers, Parks
      recreation centers
- [x] A free listing needs a quote from the source
- [ ] Real dates, ages and venues for the Santa's Knights entries (from the partners)
- [ ] Drop sessions that disappear from a source, only after a complete successful import
- [ ] Tell "every date cancelled" apart from "no dates yet"
- [x] Page through public listing reads beyond the database response cap
- [ ] Page through upstream feeds that reach their row limits
- [ ] Find new sources (AI-assisted discovery). Needs a provider and budget decision

## Operations

- [x] Deployed on Vercel with the Supabase database
- [x] Import endpoint refuses calls without the secret
- [ ] Pull request into `main`, so GitHub's checks run on this work
- [ ] Someone owns failed imports and hides listings that ended
- [ ] Rewrite `docs/next-steps.md` (last updated 2026-11-11; predates the organizer side)

## Left out on purpose

Common on Luma, Partiful and ClassPass, but not a fit here.

- Payments and paid tickets: every event is free.
- Credits, late-cancel fees and cancellation cutoffs: nothing to charge. No-shows are handled by
  releasing spots instead.
- Ratings and reviews: hard to moderate, and they would mostly rate volunteers.
- Public guest lists, comments, photos and polls: attendees include minors.
- "Maybe" and "can't go" replies: a spot is either held or free.
- Approving each sign-up: classes are open to anyone; hosts are vetted instead.
- Phone sign-in and Wallet passes: paid per message or per certificate, for little gain over email
  and the ticket page.
