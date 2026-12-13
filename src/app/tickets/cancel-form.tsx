"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { cancelTicket } from "./actions";

// "Cancel ticket" opens to one question and one button, so a ticket is never cancelled by a
// single stray tap. The summary is as tall as the button it sits beside, and the form opens under
// it without moving it.
export function CancelForm({
  registrationId,
  attendee,
}: {
  registrationId: string;
  attendee: string;
}) {
  const [state, action, pending] = useActionState(cancelTicket, null);
  return (
    <details className="min-w-0 flex-1" open={state?.ok === false || undefined}>
      <summary className="disclosure py-3 text-sm text-destructive">
        Cancel ticket <span className="sr-only">for {attendee}</span>
      </summary>
      <form action={action} className="space-y-3 pb-1">
        <input type="hidden" name="registrationId" value={registrationId} />
        <p className="text-sm">Cancel the ticket for {attendee}?</p>
        <Button size="lg" variant="destructive" type="submit" disabled={pending}>
          {pending ? "Cancelling…" : "Confirm cancellation"}
        </Button>
        <FieldError>{state?.ok === false && state.message}</FieldError>
      </form>
    </details>
  );
}
