# Santa’s Knights platform audit · December 13, 2026

> **MVP decision after this audit**
> Hosts can publish immediately. The original host approval recommendation below is superseded.
> Moderators review reports at `/staff`. Hiding an event or suspending its host now blocks roster
> access and check-in, and puts tickets on hold. See [the moderation workflow](launch.md#review-reports).

## Pilot decision

Keep the directory open for browsing. Invite a small group of known teachers to prepare drafts.
Before encouraging families to register children, put a person in charge of host approval, verify
accounts and agree on the guardian workflow. The biggest immediate supply gap is a reliable date
and location for a class a family can actually attend.

## What a visitor could find

I built the app locally from the new branch and read the public directory against the configured
database. The New York week was December 13–19. These are session counts, so a recurring class
can count more than once.

| Public results | Dated this week | Ongoing with no confirmed date |
| --- | ---: | ---: |
| Organizer posts | 1 | 0 |
| NYC Parks events | 97 | 0 |
| Curated programs | 0 | 6 |
| Martial arts subset across all sources | 0 | 6 |

None of the 97 Parks sessions had structured age text. The six martial arts programs include three
Santa’s Knights offerings, Henry Street, Abadá and NYC Cops & Kids. The age bands on the youth
listings skew toward teens. Do not infer elementary-age availability from a title. A separate
public read found one unverified recreation-center martial arts session this week. It stays off
the free list until participation cost is substantiated.

There were 622 active imported listings across all dates, 290 with a free cost status. That number
includes past dates. The latest free records seen for Parks events and curated programs were dated
December 12. This snapshot does not establish that every scheduled job ran successfully.

## Findings by journey

### Before a public youth pilot

1. **Host approval.** A signed-in account can create an organization, attest that the event is free
   and publish with a future meeting. Membership checks protect the roster, but nobody at Santa’s
   Knights has to review the host. See `src/server/events/organizers.ts`, `manage.ts` and
   `public.ts`. Allow drafts immediately. Require a staff decision before public listing, direct
   access and RSVP. Include suspension, an appeal contact, a report link and a record of who
   decided. Review existing hosts before switching on enforcement.
2. **Account ownership.** `src/server/auth-actions.ts` sets email confirmation administratively.
   The app has no password recovery. Set up delivery and verification, then reconcile existing
   accounts and sessions before allowing email links, third-party sign-in or teammate invitations.
   Do not send ticket links to unverified addresses.
3. **Families and data.** A parent can enter up to six attendee names per offering. Ages are
   optional display text. There is no age check, guardian consent record or emergency contact
   workflow. Define the adult account holder, supervision requirements, minimum information and
   deletion schedule with management. Use guardian contact for youth classes. Avoid collecting a
   full birth date unless necessary.
4. **Tickets and attendance.** Anyone holding a ticket URL can see the name, schedule and venue.
   The page requests no indexing and no referrer. Staff check-in and CSV export require organization
   membership. CSV includes names and email addresses. Decide whether a shared ticket should show
   less information, when it should expire and who needs exports. Hiding a host blocks public
   discovery and new sign-ups but does not itself cancel tickets or revoke roster access. Define
   what suspension means for existing families and staff.

### Reliability and usability

- Weekly browsing, borough and activity filters, a map, directions, multi-date RSVP, courses,
  capacity, automatic waitlist promotion, cancellations, QR check-in, walk-ins and exports exist.
  The server tests cover outsider access, time changes and booking rules. Walk-ins can exceed
  capacity. Decide whether a venue limit must also apply at the door.
- A changed date, cancellation or promotion has no automatic notice. A family must check the site
  again. Prioritize delivery of changes and confirmations before reminders. Give guardians a way
  to ask the organizer a question without exposing personal addresses or opening child messaging.
- The organizer door shortcut can select an earlier meeting on a multi-session day. Use the
  current or next meeting and keep every roster reachable. Test the flow on phones with two
  sessions, a waitlist and a walk-in.
- The directory streams its shell and loads MapLibre separately. The map still depends on external
  tiles. Measure load on a slow phone, offer tap-to-load if needed and verify keyboard navigation,
  zoom, screen reader announcements and the list without WebGL. A streamed missing event can
  return HTTP 200. Check social preview URLs on the deployed domain.
- This branch adds an inclusive martial arts shortcut and preserves the broader feed. It surfaces
  neighborhood, discipline, eligibility and registration instructions, separates read failures
  from empty results, and pages through free listing rows. It also takes returning organizers
  back to their event list and defaults new drafts to martial arts.

## How the feed works

`vercel.json` schedules four deterministic adapters. `src/app/api/cron/ingest/route.ts` checks the
cron secret. The runner validates candidates, records outcomes and writes by source and key.
The public path requires matching evidence for each free status. There is no autonomous source
finder, lead review page or outreach sender.

| Adapter | Frequency | Public contribution and failure behavior |
| --- | --- | --- |
| Curated | Daily | Rechecks six approved entries. A missing quote or unreadable page downgrades the entry to unverified. The run can still look successful. |
| Parks events | Daily | Reads up to 2,000 Open Data rows. Requires explicit wording or verified program evidence. A full response or missing policy marks the scan incomplete. |
| NYC Aging | Weekly | Reads up to 5,000 rows. Free center membership alone leaves classes unverified. |
| Parks recreation centers | Weekly | Reads martial arts schedules sequentially with a time budget. Stops on refusal and keeps partial work. Cost remains unverified. |

### Fix before expanding collection

- Assign an operator to review stale runs, sudden drops in verified sessions and quote failures.
  Track the last successful scan separately from the source timestamp set before collection.
- Keep a record of whether a program ever had dates. The public database policy hides cancelled
  occurrences, so `src/server/listing-rows.ts` cannot distinguish all dates cancelled from never
  scheduled. An empty array alone cannot resolve this. Only retire missing sessions after a
  successful scan covering their dates. Protect manual hides from later imports.
- The new pagination covers top-level public listings. Upstream feed caps and nested occurrence
  and evidence volumes remain separate concerns. Move week projection closer to storage as history
  grows. Preserve truly undated programs and the newest matching evidence.
- Resolve duplicates across sources and native events. Keep the original citation and let an
  approved teacher claim a listing through staff review.

## Build order and acceptance criteria

1. **Get actual dates.** Ask the six existing programs for the next session, local start and end,
   venue, eligible ages, equipment, registration link and any required fees. Record confirmation
   date and source. Success means a family can pick a dated class with explicit eligibility.
2. **Approve teachers and support guardians.** Implement the pilot controls above. Exercise draft,
   approval, suspension, RSVP, cancellation and notice delivery with test accounts. Validate both
   direct links and directory results, including existing events.
3. **Discovery assistant.** Start with public organization schedules and approved feeds. Prefer
   structured data, cache results and honor source restrictions. Treat fetched text as untrusted.
   Extract candidate facts with a URL, supporting excerpt and observation time per claim. Send
   missing dates, ambiguous fees, conflicting ages and duplicates to a human queue. Give the model
   no publishing credentials. Record cost per newly verified dated class.
4. **Outreach assistant.** Maintain a separate organization queue with the public contact source,
   last contact, reviewer, opt-out and next action. Deduplicate organizations before drafting.
   Start with a specific request to confirm a class or claim a draft. Require staff approval before
   sending, respect opt-outs across campaigns and never use attendee or guardian data as leads.
   No outreach was sent and no provider was provisioned.
5. **Measure benefit.** Review weekly dated martial arts sessions by borough and age coverage,
   searches with no dated match, time from teacher draft to first class, confirmed RSVPs,
   attendance, corrections and outreach opt-outs. Keep external registration clicks separate
   from confirmed attendance.

## Scope and evidence

Base `2287d10` contains the remote main, event-platform and frontend-luma tips verified on December
13. Review covered repository code, migrations, CI, scheduled jobs, tests, public data and local
production HTML. No live account creation, registrations, roster reads, cron runs or writes were
performed. Deployment configuration, signed-in browser behavior, accessibility on devices and
source permissions for future collectors still need separate verification.
