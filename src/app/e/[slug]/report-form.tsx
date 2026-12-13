"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type { ReportResult } from "./actions";

export function ReportForm({
  action,
}: {
  action: (previous: ReportResult, data: FormData) => Promise<ReportResult>;
}) {
  const [state, submit, pending] = useActionState(action, null);
  if (state?.ok) {
    return (
      <output id="report" className="block py-2 text-sm">
        {state.value
          ? "Thanks. Your report is in the Santa’s Knights moderation queue."
          : "You already have a report awaiting review for this event."}
      </output>
    );
  }

  return (
    <form
      id="report"
      action={submit}
      className="mt-2 grid justify-items-start gap-3"
      onReset={(event) => {
        if (state) event.preventDefault();
      }}
    >
      <Field>
        <Label htmlFor="reason">What should we check?</Label>
        <p id="reason-help" className="text-sm text-muted-foreground">
          Tell us if the event costs money, seems unsafe or has incorrect details. Only moderators
          see your report. Leave out children’s personal information.
        </p>
        <Textarea
          id="reason"
          name="reason"
          required
          maxLength={500}
          aria-describedby="reason-help"
        />
        {state && <FieldError>{state.message.split("\n")[0]}</FieldError>}
      </Field>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Sending…" : "Send report"}
      </Button>
    </form>
  );
}
