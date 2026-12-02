"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/organize/action-form";
import type { EventDetails, MeetingInput, NewEvent } from "@/lib/events/schema";
import { requireAccount } from "@/server/auth";
import { attempt, type ActionResult } from "@/server/db";
import { addWalkIn, setCheckIn } from "@/server/events/door";
import {
  addDates,
  cancelEvent,
  cancelMeeting,
  createEvent,
  manageEvent,
  moveMeeting,
  publishEvent,
  setCapacity,
  setLocation,
  updateDetails,
} from "@/server/events/manage";
import { addMember, createOrganization, myOrganizations } from "@/server/events/organizers";
import { geocode } from "@/server/geocode";

// Reads the forms and calls the rules in src/server/events, which check who is asking and what
// was sent. The casts below only name what was sent: the rules decode it.

const LABEL: Record<string, string> = {
  title: "Title",
  activity: "Activity",
  description: "Description",
  venue: "Venue",
  address: "Street address",
  city: "City",
  borough: "Borough",
  ages: "Ages",
  whatToBring: "What to bring",
  capacity: "Capacity",
  day: "Date",
  startTime: "Start",
  endTime: "End",
};

// A schema refusal names the field after the sentence, as `at ["details"]["title"]`.
function refusal(message: string): FormState {
  const [text = "", path = ""] = message.split("\n  at ");
  const label = LABEL[/\["(\w+)"\]$/.exec(path)?.[1] ?? ""];
  // Organizers know a sign-up as their event.
  const sentence = text.replace("That offering", "That event");
  return { error: label ? `${label}: ${sentence}` : sentence };
}

// Shows the page as it is now, or why nothing changed.
function settle(result: ActionResult<unknown>): FormState {
  if (!result.ok) return refusal(result.message);
  refresh();
  return {};
}

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};
const optional = (form: FormData, name: string) => text(form, name) || null;

const readDetails = (form: FormData) =>
  ({
    title: text(form, "title"),
    description: text(form, "description"),
    activity: text(form, "activity"),
    venue: text(form, "venue"),
    address: optional(form, "address"),
    city: optional(form, "city"),
    borough: optional(form, "borough"),
    ages: optional(form, "ages"),
    whatToBring: optional(form, "whatToBring"),
  }) as EventDetails;

// Empty means no limit.
function readCapacity(form: FormData) {
  const value = text(form, "capacity");
  return value === "" ? null : Number(value);
}

const readDate = (form: FormData): MeetingInput => ({
  day: text(form, "day"),
  startTime: text(form, "startTime"),
  endTime: text(form, "endTime"),
});

function readDates(form: FormData): MeetingInput[] {
  try {
    const dates: unknown = JSON.parse(text(form, "dates"));
    return Array.isArray(dates) ? (dates as MeetingInput[]) : [];
  } catch {
    return [];
  }
}

const NO_DATES = { error: "Add at least one date." };

export async function createEventAction(_: FormState, form: FormData): Promise<FormState> {
  const account = await requireAccount("/organize/new");
  if (!form.has("free")) return { error: "Only events that are free to attend can be listed." };
  const booking = text(form, "booking");
  const meetings = booking === "one_time" ? [readDate(form)] : readDates(form);
  if (meetings.length === 0) return NO_DATES;

  let orgId = text(form, "orgId");
  if (!orgId) {
    // An earlier try may have made the organizer and then been refused the event.
    const mine = await attempt(myOrganizations(account));
    if (!mine.ok) return refusal(mine.message);
    orgId = mine.value[0]?.id ?? "";
  }
  if (!orgId) {
    const made = await attempt(createOrganization(account, text(form, "host")));
    if (!made.ok) return { error: `Who is hosting: ${made.message}` };
    orgId = made.value;
  }

  const details = readDetails(form);
  const event = { details, booking, capacity: readCapacity(form), meetings };
  const created = await attempt(createEvent(account, orgId, event as unknown as NewEvent));
  if (!created.ok) return refusal(created.message);
  const { id } = created.value;

  const point = await geocode(details);
  if (point) await attempt(setLocation(account, id, point));
  return redirect(`/organize/events/${id}`);
}

export async function updateDetailsAction(
  eventId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}/edit`);
  const details = readDetails(form);
  const before = await attempt(manageEvent(account, eventId));
  if (!before.ok) return refusal(before.message);
  const updated = await attempt(updateDetails(account, eventId, details));
  if (!updated.ok) return refusal(updated.message);

  const { address, city, borough } = before.value;
  if (address !== details.address || city !== details.city || borough !== details.borough) {
    await attempt(setLocation(account, eventId, await geocode(details)));
  }
  return redirect(`/organize/events/${eventId}`);
}

export async function publishAction(eventId: string): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  return settle(await attempt(publishEvent(account, eventId)));
}

export async function cancelEventAction(eventId: string): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  return settle(await attempt(cancelEvent(account, eventId)));
}

export async function addDatesAction(
  eventId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  const dates = readDates(form);
  if (dates.length === 0) return NO_DATES;
  return settle(await attempt(addDates(account, eventId, dates)));
}

export async function moveDateAction(
  eventId: string,
  meetingId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  return settle(await attempt(moveMeeting(account, meetingId, readDate(form))));
}

export async function cancelDateAction(eventId: string, meetingId: string): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  return settle(await attempt(cancelMeeting(account, meetingId)));
}

export async function setCapacityAction(
  eventId: string,
  offeringId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  return settle(await attempt(setCapacity(account, offeringId, readCapacity(form))));
}

export async function addMemberAction(
  eventId: string,
  orgId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount(`/organize/events/${eventId}`);
  return settle(await attempt(addMember(account, orgId, text(form, "email"))));
}

// `returnTo` is the page the button is on: the door, or a scanned ticket.
export async function checkInAction(
  returnTo: string,
  registrationId: string,
  meetingId: string,
  present: boolean,
): Promise<FormState> {
  const account = await requireAccount(returnTo);
  return settle(await attempt(setCheckIn(account, registrationId, meetingId, present)));
}

export async function addWalkInAction(
  meetingId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount(`/organize/door/${meetingId}`);
  const result = await attempt(addWalkIn(account, meetingId, text(form, "name")));
  return result.ok ? settle(result) : { error: `Name: ${result.message}` };
}
