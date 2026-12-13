/* eslint-disable no-await-in-loop -- These tests use one PGlite connection and fixture state. */
import type { Effect } from "effect";
import type { SqlClient } from "effect/sql/SqlClient";
import { afterAll, beforeAll, expect, it } from "vitest";

import { addWalkIn, findForCheckIn, roster, setCheckIn } from "./door";
import {
  addDates,
  cancelEvent,
  cancelMeeting,
  createEvent,
  manageEvent,
  moveMeeting,
  myEvents,
  publishEvent,
  setCapacity,
  setLocation,
  updateDetails,
} from "./manage";
import { addMember, listMembers, myOrganizations } from "./organizers";
import { eventBySlug, upcoming } from "./public";
import { cancelRegistration, myTickets, register, ticketByCode } from "./registrations";
import { hostsToReview, moderateEvent, reportEvent, reviewHost } from "./staff";
import { account, date, fixture, newEvent, staffAccount, testDatabase } from "./test-support";

const { db, run, setup, close } = testDatabase();
beforeAll(setup, 20_000);
afterAll(close);

it("promotes the oldest waiting attendees when cancellation or a capacity increase frees seats", async () => {
  const { owner, offering } = await run(fixture());
  const attendee = await run(account("attendee"));
  const ids = [offering.id];
  const [first, second, third] = await run(register(attendee, ids, ["First", "Second", "Third"]));
  expect(first?.status).toBe("confirmed");
  expect(second?.waitlistPosition).toBe(1);
  expect(third?.waitlistPosition).toBe(2);
  await run(cancelRegistration(attendee, first!.registrationId));
  const [newcomer] = await run(register(attendee, ids, ["Newcomer"]));
  expect((await run(ticketByCode(second!.code))).status).toBe("confirmed");
  expect(newcomer?.waitlistPosition).toBe(2);
  await run(setCapacity(owner, offering.id, 2));
  expect((await run(ticketByCode(third!.code))).status).toBe("confirmed");
  expect((await run(ticketByCode(newcomer!.code))).waitlistPosition).toBe(1);
  await expect(run(setCapacity(owner, offering.id, 1))).rejects.toMatchObject({ _tag: "Invalid" });
  await run(setCapacity(owner, offering.id, null));
  expect((await run(ticketByCode(newcomer!.code))).status).toBe("confirmed");
});

it("reuses tickets for matching names and caps active attendees atomically per offering", async () => {
  const { offering } = await run(fixture());
  const attendee = await run(account("group"));
  const ids = [offering.id];
  const [first] = await run(register(attendee, ids, ["   Sam "]));
  expect(await run(register(attendee, ids, ["sam", "SAM"]))).toEqual([first]);
  await expect(run(register(attendee, ids, ["A", "B", "C", "D", "E", "F"]))).rejects.toMatchObject({
    _tag: "Invalid",
  });
  expect(await run(myTickets(attendee))).toHaveLength(1);
  await run(register(attendee, ids, ["A", "B", "C", "D", "E"]));
  await run(cancelRegistration(attendee, first!.registrationId));
  const [again] = await run(register(attendee, ids, ["Sam"]));
  expect(again?.code).not.toBe(first?.code);
  expect(again?.status).toBe("waitlisted");
});

it("closes an entire course at its first live date and does not promote after it starts", async () => {
  const { owner, offering, meetingId } = await run(
    fixture(
      newEvent({
        booking: "course",
        meetings: [date("2099-05-01"), date("2099-06-01")],
      }),
    ),
  );
  const attendee = await run(account("course"));
  const [first, waiting] = await run(register(attendee, [offering.id], ["One", "Two"]));
  await run(moveMeeting(owner, meetingId, date("2000-05-01")));
  expect((await run(ticketByCode(first!.code))).canCancel).toBe(false);
  await expect(run(register(attendee, [offering.id], ["Three"]))).rejects.toMatchObject({
    _tag: "Closed",
  });
  await expect(run(cancelRegistration(attendee, first!.registrationId))).rejects.toMatchObject({
    _tag: "Closed",
  });
  await run(cancelRegistration(owner, first!.registrationId));
  await run(setCapacity(owner, offering.id, 2));
  expect((await run(ticketByCode(waiting!.code))).status).toBe("waitlisted");
});

it("keeps tickets when a course still has a date and cancels them when its last date is removed", async () => {
  const { owner, offering, meetingId } = await run(
    fixture(
      newEvent({
        booking: "course",
        meetings: [date("2099-05-01"), date("2099-06-01")],
      }),
    ),
  );
  const [confirmed, waiting] = await run(register(owner, [offering.id], ["One", "Two"]));
  await run(cancelMeeting(owner, meetingId));
  expect((await run(ticketByCode(confirmed!.code))).status).toBe("confirmed");
  await run(cancelMeeting(owner, offering.meetings[1]!.id));
  expect((await run(ticketByCode(confirmed!.code))).status).toBe("cancelled");
  expect((await run(ticketByCode(waiting!.code))).status).toBe("cancelled");
  await expect(run(register(owner, [offering.id], ["New"]))).rejects.toMatchObject({
    _tag: "Closed",
  });
});

it("keeps draft events private, requires a future date to publish, and makes cancellation final", async () => {
  const { owner, id, slug, offering, meetingId } = await run(fixture(newEvent(), false));
  await expect(run(eventBySlug(slug))).rejects.toMatchObject({ _tag: "NotFound" });
  await expect(run(register(owner, [offering.id], ["Guest"]))).rejects.toMatchObject({
    _tag: "Closed",
  });
  await run(moveMeeting(owner, meetingId, date("2000-01-01")));
  await expect(run(publishEvent(owner, id))).rejects.toMatchObject({ _tag: "Invalid" });
  await run(moveMeeting(owner, meetingId, date("2099-06-01")));
  expect((await run(manageEvent(owner, id))).offerings[0]?.meetings[0]?.id).toBe(meetingId);
  const title = "Park Practice, Afternoon";
  await run(updateDetails(owner, id, { ...newEvent().details, title }));
  await run(publishEvent(owner, id));
  expect((await run(eventBySlug(slug))).title).toBe(title);
  const [confirmed, waiting] = await run(register(owner, [offering.id], ["Guest", "Next"]));
  await run(cancelEvent(owner, id));
  expect((await run(eventBySlug(slug))).status).toBe("cancelled");
  expect(
    (await run(myTickets(owner)))
      .filter((ticket) => [confirmed?.code, waiting?.code].includes(ticket.code))
      .map((ticket) => ticket.status),
  ).toEqual(["cancelled", "cancelled"]);
  await expect(run(register(owner, [offering.id], ["Guest"]))).rejects.toMatchObject({
    _tag: "Closed",
  });
  await expect(run(publishEvent(owner, id))).rejects.toMatchObject({ _tag: "Closed" });
});

it("does not promote or take new sign-ups while the organization is hidden", async () => {
  const { owner, orgId, slug, offering } = await run(fixture());
  const [first, waiting] = await run(register(owner, [offering.id], ["First", "Waiting"]));
  await db.query("update app.organizations set hidden_at = now() where id = $1", [orgId]);
  await expect(run(eventBySlug(slug))).rejects.toMatchObject({ _tag: "NotFound" });
  await run(cancelRegistration(owner, first!.registrationId));
  expect((await run(ticketByCode(waiting!.code))).status).toBe("waitlisted");
  await expect(run(register(owner, [offering.id], ["New"]))).rejects.toMatchObject({
    _tag: "Closed",
  });
  await db.query("update app.organizations set hidden_at = null where id = $1", [orgId]);
  const [newcomer] = await run(register(owner, [offering.id], ["New"]));
  expect((await run(ticketByCode(waiting!.code))).status).toBe("confirmed");
  expect(newcomer?.status).toBe("waitlisted");
});

it("lets a family sign up as soon as a first-time host publishes", async () => {
  const family = await run(account("family"));
  const { id, slug, offering } = await run(fixture());
  expect((await run(eventBySlug(slug))).id).toBe(id);
  expect((await run(register(family, [offering.id], ["Child"])))[0]?.status).toBe("confirmed");
});

it("keeps reported events live, counts each account once and only dismisses reports staff saw", async () => {
  const { id, slug, offering } = await run(fixture());
  const staff = await run(staffAccount());
  const family = await run(account("family"));
  const neighbor = await run(account("neighbor"));
  const reports = async () =>
    (await run(hostsToReview(staff)))
      .flatMap((host) => host.events)
      .find((event) => event.id === id)!.reports;
  await expect(run(reportEvent(family, slug, "  "))).rejects.toMatchObject({ _tag: "Invalid" });
  await run(reportEvent(family, slug, "  Wrong location  "));
  await run(reportEvent(family, slug, "Wrong location"));
  const seen = await reports();
  expect(seen.map((report) => report.reason)).toEqual(["Wrong location"]);
  await run(reportEvent(neighbor, slug, "Fee required"));
  expect((await run(eventBySlug(slug))).id).toBe(id);
  expect((await run(register(family, [offering.id], ["Guest"])))[0]?.status).toBe("confirmed");
  await run(
    moderateEvent(
      staff,
      id,
      "dismissed",
      seen.map((report) => report.id),
    ),
  );
  expect((await reports()).map((report) => report.reason)).toEqual(["Fee required"]);
  await run(reportEvent(family, slug, "Class moved again"));
  expect(await reports()).toHaveLength(2);
});

it("limits reports to public pages and keeps reservations intact during a takedown", async () => {
  const { id, slug, owner, offering, meetingId } = await run(fixture(newEvent(), false));
  const staff = await run(staffAccount());
  const family = await run(account("visitor"));
  await expect(run(reportEvent(family, slug, "Draft"))).rejects.toMatchObject({ _tag: "NotFound" });
  await run(publishEvent(owner, id));
  const [guest] = await run(register(family, [offering.id], ["Guest"]));
  await run(reportEvent(family, slug, "Wrong time"));
  const event = async () =>
    (await run(hostsToReview(staff)))
      .flatMap((host) => host.events)
      .find((entry) => entry.id === id)!;
  await run(
    moderateEvent(
      staff,
      id,
      "hidden",
      (await event()).reports.map((report) => report.id),
    ),
  );
  expect((await event()).reports).toHaveLength(0);
  await expect(run(eventBySlug(slug))).rejects.toMatchObject({ _tag: "NotFound" });
  await expect(run(reportEvent(family, slug, "Hidden"))).rejects.toMatchObject({
    _tag: "NotFound",
  });
  await expect(run(publishEvent(owner, id))).rejects.toMatchObject({ _tag: "Closed" });
  await expect(run(register(family, [offering.id], ["Other"]))).rejects.toMatchObject({
    _tag: "Closed",
  });
  await expect(
    run(setCheckIn(owner, guest!.registrationId, meetingId, true)),
  ).rejects.toMatchObject({ _tag: "Closed" });
  expect((await run(ticketByCode(guest!.code))).event.hidden).toBe(true);
  await run(moderateEvent(staff, id, "restored", []));
  expect((await run(eventBySlug(slug))).status).toBe("published");
  expect(await run(ticketByCode(guest!.code))).toMatchObject({
    status: "confirmed",
    event: { hidden: false },
  });
});

it("lets staff permanently cancel both confirmed and waitlisted tickets even after hiding", async () => {
  const { owner, id, slug, offering } = await run(fixture());
  const staff = await run(staffAccount());
  const family = await run(account("visitor"));
  await run(register(family, [offering.id], ["First", "Second"]));
  await run(moderateEvent(staff, id, "hidden", []));
  await run(moderateEvent(staff, id, "cancelled", []));
  expect((await run(myTickets(family))).map((ticket) => ticket.status)).toEqual([
    "cancelled",
    "cancelled",
  ]);
  await expect(run(eventBySlug(slug))).rejects.toMatchObject({ _tag: "NotFound" });
  await run(moderateEvent(staff, id, "restored", []));
  expect((await run(eventBySlug(slug))).status).toBe("cancelled");
  await expect(run(publishEvent(owner, id))).rejects.toMatchObject({ _tag: "Closed" });
});

it("takes a suspended host offline, warns ticket holders and closes the sign-up list", async () => {
  const staff = await run(staffAccount());
  const family = await run(account("family"));
  const { owner, orgId, slug, offering, meetingId } = await run(fixture());
  const [guest] = await run(register(family, [offering.id], ["Child"]));
  await run(reviewHost(staff, orgId, "suspended", "Complaint"));
  await expect(run(eventBySlug(slug))).rejects.toMatchObject({ _tag: "NotFound" });
  expect((await run(ticketByCode(guest!.code))).event.hidden).toBe(true);
  for (const read of [roster(owner, meetingId), findForCheckIn(owner, guest!.code)]) {
    await expect(run<unknown, unknown>(read)).rejects.toMatchObject({ _tag: "Forbidden" });
  }
  await expect(run(addWalkIn(owner, meetingId, "Guest"))).rejects.toMatchObject({ _tag: "Closed" });
  await run(reviewHost(staff, orgId, "reinstated", ""));
  expect((await run(ticketByCode(guest!.code))).event.hidden).toBe(false);
  expect(await run(roster(owner, meetingId))).toHaveLength(1);
});

it("checks in only confirmed attendees on their own live date and permits walk-ins at capacity", async () => {
  const { owner, id, offering, meetingId } = await run(
    fixture(
      newEvent({
        booking: "each_date",
        meetings: [date("2099-06-01"), date("2099-06-02")],
      }),
    ),
  );
  const otherDate = (await run(manageEvent(owner, id))).offerings[1]!.meetings[0]!.id;
  const [guest, waiting] = await run(register(owner, [offering.id], ["Guest", "Waiting"]));
  await expect(
    run(setCheckIn(owner, waiting!.registrationId, meetingId, true)),
  ).rejects.toMatchObject({ _tag: "Invalid" });
  await expect(
    run(setCheckIn(owner, guest!.registrationId, otherDate, true)),
  ).rejects.toMatchObject({ _tag: "Invalid" });
  for (const present of [true, true, false, false]) {
    await run(setCheckIn(owner, guest!.registrationId, meetingId, present));
    expect((await run(findForCheckIn(owner, guest!.code))).entry.checkedIn).toBe(present);
  }
  const walkIn = await run(addWalkIn(owner, meetingId, "At the door"));
  expect(walkIn).toMatchObject({ checkedIn: true, status: "confirmed", walkIn: true });
  await run(cancelRegistration(owner, waiting!.registrationId));
  expect((await run(roster(owner, meetingId))).map((entry) => entry.code)).toEqual([
    guest!.code,
    walkIn.code,
  ]);
  await run(cancelMeeting(owner, meetingId));
  await expect(
    run(setCheckIn(owner, guest!.registrationId, meetingId, true)),
  ).rejects.toMatchObject({ _tag: "Closed" });
});

it("preserves local time across daylight saving and refuses a nonexistent time", async () => {
  const winter = date("2026-03-07");
  const summer = date("2026-03-09");
  const { owner, id } = await run(
    fixture(newEvent({ booking: "each_date", meetings: [winter] }), false),
  );
  await run(addDates(owner, id, [summer]));
  await expect(
    run(addDates(owner, id, [{ day: "2026-03-08", startTime: "02:30", endTime: "04:00" }])),
  ).rejects.toMatchObject({ _tag: "Invalid" });
  const page = await run(manageEvent(owner, id));
  expect(page.offerings.map((offering) => offering.meetings[0])).toMatchObject([winter, summer]);
  const { rows } = await db.query<{ starts: string }>(
    `
    select to_char(m.starts_at at time zone 'UTC', 'HH24:MI') as starts
    from app.meetings m join app.offerings o on o.id = m.offering_id
    where o.event_id = $1 order by m.starts_at
  `,
    [id],
  );
  expect(rows.map(({ starts }) => starts)).toEqual(["14:00", "13:00"]);
});

it("gives a repeating event one live date per start time", async () => {
  const first = date("2031-05-05");
  const second = date("2031-05-12");
  const { owner, id } = await run(fixture(newEvent({ booking: "each_date", meetings: [first] })));
  for (const dates of [[first], [second, second]]) {
    await expect(run(addDates(owner, id, dates))).rejects.toMatchObject({ _tag: "Invalid" });
  }
  await run(addDates(owner, id, [second]));
  const later = (await run(manageEvent(owner, id))).offerings.find(
    (offering) => offering.meetings[0]?.day === second.day,
  )!;
  await expect(run(moveMeeting(owner, later.meetings[0]!.id, first))).rejects.toMatchObject({
    _tag: "Invalid",
  });
  expect((await run(manageEvent(owner, id))).offerings).toHaveLength(2);
});

it("keeps a map point only for the address it was found for", async () => {
  const before = { ...newEvent().details, address: "1 Old Street" };
  const after = { ...before, address: "2 New Street" };
  const point = { latitude: 40.8, longitude: -73.9 };
  const { owner, id } = await run(fixture(newEvent({ details: before })));
  await run(setLocation(owner, id, before, point));
  await run(updateDetails(owner, id, after));
  const stored = async () =>
    (
      await db.query<{ latitude: number | null }>("select latitude from app.events where id = $1", [
        id,
      ])
    ).rows[0]!.latitude;
  expect(await stored()).toBeNull();
  // A lookup for the old address that finishes late changes nothing.
  await run(setLocation(owner, id, before, point));
  expect(await stored()).toBeNull();
  await run(setLocation(owner, id, after, point));
  expect(await stored()).toBe(point.latitude);
});

it("lists a week of live dates, without hidden events or cancelled dates", async () => {
  // Leave a day of margin on either side of the New York window for midnight rollover.
  const {
    rows: [local],
  } = await db.query<{ first: string; second: string; outside: string }>(`
    select (today + 1)::text as first, (today + 2)::text as second, (today + 8)::text as outside
    from (select (now() at time zone 'America/New_York')::date as today) local
  `);
  const shown = await run(
    fixture(
      newEvent({
        booking: "each_date",
        meetings: [date(local!.first), date(local!.second), date(local!.outside)],
      }),
    ),
  );
  const hidden = await run(fixture(newEvent({ meetings: [date(local!.second)] })));
  const cancelled = await run(fixture(newEvent({ meetings: [date(local!.second)] })));
  const draft = await run(fixture(newEvent({ meetings: [date(local!.second)] }), false));
  await db.query("update app.events set hidden_at = now() where id = $1", [hidden.id]);
  await run(cancelMeeting(cancelled.owner, cancelled.meetingId));
  const cards = (await run(upcoming())).filter((card) =>
    [shown.id, hidden.id, cancelled.id, draft.id].includes(card.eventId),
  );
  expect(cards.map((card) => [card.eventId, card.day])).toEqual([
    [shown.id, local!.first],
    [shown.id, local!.second],
  ]);
});

it("adds existing accounts case-insensitively and rejects unknown emails", async () => {
  const { owner, orgId } = await run(fixture());
  const other = await run(account("new-member"));
  await expect(run(addMember(owner, orgId, "missing@example.org"))).rejects.toMatchObject({
    _tag: "Invalid",
  });
  await run(addMember(owner, orgId, other.email.toUpperCase()));
  expect(await run(listMembers(other, orgId))).toContainEqual({
    userId: other.id,
    email: other.email,
  });
});

it("refuses every organizer operation to a nonmember", async () => {
  const { owner, id, orgId, offering, meetingId } = await run(fixture());
  const outsider = await run(account("outsider"));
  const [guest] = await run(register(owner, [offering.id], ["Guest"]));
  const input = newEvent();
  const operations = {
    listMembers: listMembers(outsider, orgId),
    addMember: addMember(outsider, orgId, outsider.email),
    createEvent: createEvent(outsider, orgId, input),
    updateDetails: updateDetails(outsider, id, input.details),
    setLocation: setLocation(outsider, id, input.details, null),
    publishEvent: publishEvent(outsider, id),
    cancelEvent: cancelEvent(outsider, id),
    cancelMeeting: cancelMeeting(outsider, meetingId),
    moveMeeting: moveMeeting(outsider, meetingId, input.meetings[0]),
    addDates: addDates(outsider, id, input.meetings),
    setCapacity: setCapacity(outsider, offering.id, null),
    manageEvent: manageEvent(outsider, id),
    cancelRegistration: cancelRegistration(outsider, guest!.registrationId),
    roster: roster(outsider, meetingId),
    addWalkIn: addWalkIn(outsider, meetingId, "Outsider"),
    setCheckIn: setCheckIn(outsider, guest!.registrationId, meetingId, true),
    findForCheckIn: findForCheckIn(outsider, guest!.code),
    // Staff only. Even hosts cannot reverse a moderation decision.
    hostsToReview: hostsToReview(outsider),
    reviewHost: reviewHost(owner, orgId, "reinstated", ""),
    moderateEvent: moderateEvent(owner, id, "restored", []),
  } satisfies Record<string, Effect.Effect<unknown, unknown, SqlClient>>;
  for (const [name, operation] of Object.entries<Effect.Effect<unknown, unknown, SqlClient>>(
    operations,
  )) {
    await expect(run(operation), name).rejects.toMatchObject({ _tag: "Forbidden" });
  }
  expect(await run(myOrganizations(outsider))).toEqual([]);
  expect(await run(myEvents(outsider))).toEqual([]);
});
