"use server";

import { refresh } from "next/cache";

import type { FormState } from "@/components/organize/action-form";
import type { EventDecision } from "@/lib/events/schema";
import { requireAccount } from "@/server/auth";
import { attempt, type ActionResult } from "@/server/db";
import { moderateEvent, reviewHost } from "@/server/events/staff";

function settle(result: ActionResult<unknown>): FormState {
  if (!result.ok) return { error: result.message.split("\n")[0] };
  refresh();
  return {};
}

export async function reviewHostAction(
  orgId: string,
  decision: "reinstated" | "suspended",
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const account = await requireAccount("/staff");
  const note = form.get("note");
  return settle(
    await attempt(reviewHost(account, orgId, decision, typeof note === "string" ? note : "")),
  );
}

export async function moderateEventAction(
  eventId: string,
  decision: EventDecision,
  reportIds: string[],
): Promise<FormState> {
  const account = await requireAccount("/staff");
  return settle(await attempt(moderateEvent(account, eventId, decision, reportIds)));
}
