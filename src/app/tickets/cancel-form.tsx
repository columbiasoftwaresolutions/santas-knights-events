"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { cancelTicket } from "./actions";

export function CancelForm({
  registrationId,
  attendee,
}: {
  registrationId: string;
  attendee: string;
}) {
  const [state, action, pending] = useActionState(cancelTicket, null);
  return (
    <details className="mt-3" open={state?.ok === false || undefined}>
      <summary className="cursor-pointer text-sm font-semibold text-destructive">
        Cancel ticket <span className="sr-only">for {attendee}</span>
      </summary>
      <form action={action} className="mt-2 space-y-2">
        <input type="hidden" name="registrationId" value={registrationId} />
        <p className="text-sm">Cancel the ticket for {attendee}?</p>
        <Button size="sm" variant="destructive" type="submit" disabled={pending}>
          {pending ? "Cancelling…" : "Confirm cancellation"}
        </Button>
        <FieldError>{state?.ok === false && state.message}</FieldError>
      </form>
    </details>
  );
}
