"use server";

import { refresh } from "next/cache";

import type { Ticket } from "@/lib/events/schema";
import { requireAccount } from "@/server/auth";
import { attempt, type ActionResult } from "@/server/db";
import { eventBySlug } from "@/server/events/public";
import { register } from "@/server/events/registrations";
import { reportEvent } from "@/server/events/staff";

type RsvpEntry = Pick<Ticket, "registrationId" | "attendeeName" | "status" | "meetings">;
export type RsvpResult = ActionResult<RsvpEntry[]> | null;

export async function rsvp(
  slug: string,
  _previous: RsvpResult,
  form: FormData,
): Promise<RsvpResult> {
  const actor = await requireAccount(`/e/${slug}`);
  const entries = form.getAll("attendee");
  const names = entries.filter((name): name is string => typeof name === "string");
  const selected = form.getAll("offering");
  if (names.length > 6 || names.length !== entries.length) {
    return { ok: false, message: "Enter up to six attendee names." };
  }

  if (!names.length || names.some((name) => !name.trim())) {
    return { ok: false, message: "Enter a name for each attendee." };
  }
  if (new Set(names.map((name) => name.trim().toLowerCase())).size !== names.length) {
    return {
      ok: false,
      message: "Use a different name for each attendee. Add a last initial if needed.",
    };
  }
  if (!selected.length) return { ok: false, message: "Choose at least one date." };

  const event = await attempt(eventBySlug(slug));
  if (!event.ok) return event;
  const offers = new Set(event.value.offerings.map((offering) => offering.id));
  const offeringIds = selected.filter(
    (id): id is string => typeof id === "string" && offers.has(id),
  );
  if (offeringIds.length !== selected.length) {
    return { ok: false, message: "Choose dates listed for this event." };
  }

  const result = await attempt(register(actor, offeringIds, names));
  if (!result.ok) return result;
  refresh();
  return {
    ok: true,
    value: result.value.map(({ registrationId, attendeeName, status, meetings }) => ({
      registrationId,
      attendeeName,
      status,
      meetings,
    })),
  };
}

export type ReportResult = ActionResult<boolean> | null;

export async function report(
  slug: string,
  _previous: ReportResult,
  form: FormData,
): Promise<ReportResult> {
  const actor = await requireAccount(`/e/${slug}#report`);
  const reason = form.get("reason");
  return attempt(reportEvent(actor, slug, typeof reason === "string" ? reason : ""));
}
