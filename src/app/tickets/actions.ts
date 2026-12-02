"use server";

import { refresh } from "next/cache";

import { requireAccount } from "@/server/auth";
import { attempt, type ActionResult } from "@/server/db";
import { cancelRegistration } from "@/server/events/registrations";

export async function cancelTicket(
  _previous: ActionResult<void> | null,
  form: FormData,
): Promise<ActionResult<void>> {
  const actor = await requireAccount("/tickets");
  const id = form.get("registrationId");
  const result = await attempt(cancelRegistration(actor, typeof id === "string" ? id : ""));
  if (result.ok) refresh();
  return result;
}
