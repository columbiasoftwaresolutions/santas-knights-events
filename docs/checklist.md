# Checklist

## Before inviting families

- [ ] Set up email delivery, confirm account ownership and support password reset.
- [ ] Send ticket links only to verified addresses. Notify families of changes, cancellations and waitlist promotions.
- [ ] Agree on guardian consent, supervision, emergency contacts, privacy wording and how long to keep names.
- [ ] Review what a shared ticket reveals, when it expires and who needs roster exports.
- [ ] Configure backups, test a restore and check sign-in limits for busy classes.
- [ ] Assign someone to [review reports](launch.md#review-reports) and contact affected families.
- [ ] Confirm dates, venues, ages, fees and a schedule contact with [Santa's Knights](source-strategy.md#questions-for-the-santas-knights-team).
- [ ] Test two sessions on the same day, a waitlist and walk-ins on a phone. Decide whether walk-ins must respect capacity.

## Accounts and messages

- [ ] Reconcile accounts created before email confirmation before enabling teammate invitations,
      Google, Apple or email links. See `src/server/auth-actions.ts`.
- [ ] Add account editing and deletion.
- [ ] Send reminders and let organizers and guardians communicate without exposing attendee addresses.
- [ ] Enforce age ranges when specified and notify staff of new reports.

## Finding events

- [ ] Age filter (kids, teens, adults, older adults)
- [ ] Near me
- [ ] Accessibility details: step-free access, women-only, beginner-friendly
- [ ] Pages for imported listings (cards link out to the source today)
- [ ] Spanish and Chinese, then other languages common in the city
- [ ] Save an event

## Event page and signing up

- [ ] Add to calendar (an `.ics` download; no outside service)
- [ ] Share button
- [ ] Event-specific preview images for shared links (currently shared across the site)
- [ ] Cover image upload (Supabase Storage)
- [ ] Show how many are going
- [ ] Missing events answer 404, not 200 (the page already says "not found")

## Organizer tools

- [ ] Release no-show spots to the waitlist once a date starts.
- [ ] Support copying events, attendance reports across dates and embedding events on the Santa's Knights site.

## Imported data and operations

- [ ] Assign someone to inspect failed or partial imports, recheck quotes and hide stale programs.
- [ ] Let visitors report imported listings and staff hide or restore them.
- [ ] Page through capped upstream feeds. Budget time for database writes and finalizing each run.
- [ ] Reconcile missing sessions only after a complete scan of the same date window. Test rescheduling,
      partial imports and the difference between fully cancelled and undated programs under public access rules.
- [ ] Confirm hosting eligibility, source reuse and attribution before expanding collection.
- [ ] Choose a provider, data policy and budget before testing automated discovery. Review candidates before publishing.
- [ ] Test keyboard and screen reader navigation, zoom and browsing without WebGL on mobile.
- [ ] Verify social preview URLs on the deployed domain.

## Out of scope

Paid tickets, credits, late fees, ratings, public guest lists, comments and photo sharing.
Hosts publish immediately. Staff can intervene after a report.
