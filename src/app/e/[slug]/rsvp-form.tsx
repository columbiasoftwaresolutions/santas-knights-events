"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { longDay } from "@/lib/dates";
import { availability, timeRange } from "@/lib/events/display";
import type { Offering } from "@/lib/events/schema";

import type { RsvpResult } from "./actions";

export function RsvpForm({
  action,
  offerings,
  eachDate,
}: {
  action: (previous: RsvpResult, data: FormData) => Promise<RsvpResult>;
  offerings: Offering[];
  eachDate: boolean;
}) {
  const [state, submit, pending] = useActionState(action, null);
  const namePrefix = useId();
  const [names, setNames] = useState([""]);
  const [selected, setSelected] = useState<string[]>([]);

  if (state?.ok) {
    return (
      <div className="space-y-3" aria-live="polite">
        <ul className="space-y-2">
          {state.value.map((entry) => (
            <li key={entry.registrationId}>
              <p className="font-semibold">
                {entry.attendeeName} · {entry.status === "confirmed" ? "Confirmed" : "Waitlisted"}
              </p>
              <p className="text-sm text-muted-foreground">
                {entry.meetings
                  .filter((meeting) => !meeting.cancelled)
                  .map(
                    (meeting) =>
                      `${longDay(meeting.day)}, ${timeRange(meeting.startTime, meeting.endTime)}`,
                  )
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
        <Link href="/tickets" className="font-semibold text-primary underline underline-offset-4">
          View my tickets
        </Link>
      </div>
    );
  }

  return (
    <form action={submit} className="space-y-5">
      {eachDate ? (
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Choose dates</legend>
          {offerings.map((offering) => {
            const meeting = offering.meetings[0]!;
            return (
              <div key={offering.id} className="flex items-start gap-3">
                <Checkbox
                  id={offering.id}
                  name="offering"
                  value={offering.id}
                  checked={selected.includes(offering.id)}
                  onCheckedChange={(checked) =>
                    setSelected((dates) =>
                      checked ? [...dates, offering.id] : dates.filter((id) => id !== offering.id),
                    )
                  }
                  disabled={pending}
                />
                <div className="space-y-1">
                  <Label htmlFor={offering.id}>
                    {longDay(meeting.day)} · {timeRange(meeting.startTime, meeting.endTime)}
                  </Label>
                  <p className="text-sm text-muted-foreground">{availability(offering)}</p>
                </div>
              </div>
            );
          })}
        </fieldset>
      ) : (
        <input type="hidden" name="offering" value={offerings[0]?.id} />
      )}

      <div className="space-y-3">
        {names.map((name, index) => {
          // Slots keep their identity because names are only added or removed at the end.
          const id = `${namePrefix}-${index}`;
          return (
            <Field key={id}>
              <Label htmlFor={id}>Attendee {index + 1} name</Label>
              <Input
                id={id}
                name="attendee"
                value={name}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setNames((entries) => entries.map((entry, i) => (i === index ? value : entry)));
                }}
                maxLength={80}
                required
                disabled={pending}
              />
            </Field>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setNames([...names, ""])}
            disabled={pending || names.length >= 6}
          >
            Add another attendee
          </Button>
          {names.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setNames(names.slice(0, -1))}
              disabled={pending}
            >
              Remove last attendee
            </Button>
          )}
        </div>
      </div>
      <FieldError>{state?.message}</FieldError>
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting…" : "RSVP"}
      </Button>
    </form>
  );
}
