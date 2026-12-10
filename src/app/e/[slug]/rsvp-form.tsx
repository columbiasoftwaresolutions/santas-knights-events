"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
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
      <div aria-live="polite">
        <ul className="divide-y divide-rule border-y border-rule">
          {state.value.map((entry) => (
            <li key={entry.registrationId} className="py-3">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-semibold">{entry.attendeeName}</span>
                <span
                  className={entry.status === "confirmed" ? "type-label text-green" : "type-label"}
                >
                  {entry.status === "confirmed" ? "Confirmed" : "Waitlisted"}
                </span>
              </p>
              <ul className="mt-1 text-sm text-muted-foreground">
                {entry.meetings
                  .filter((meeting) => !meeting.cancelled)
                  .map((meeting) => (
                    <li key={meeting.id}>
                      {longDay(meeting.day)}, {timeRange(meeting.startTime, meeting.endTime)}
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <Link href="/tickets" className={buttonVariants({ variant: "outline", size: "cta" })}>
            View my events
          </Link>
        </div>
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
                  aria-describedby={`${offering.id}-facts`}
                  disabled={pending}
                />
                {/* The label is the day; the time and the spots sit under it, so nothing is left
                    dangling at the end of a line on a phone. */}
                <div className="space-y-1 text-sm">
                  <Label htmlFor={offering.id}>{longDay(meeting.day)}</Label>
                  <p id={`${offering.id}-facts`} className="flex flex-wrap gap-x-3">
                    <span>{timeRange(meeting.startTime, meeting.endTime)}</span>
                    <span className="text-muted-foreground">{availability(offering)}</span>
                  </p>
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
      <Button type="submit" size="cta" disabled={pending}>
        {pending ? "Submitting…" : "RSVP"}
      </Button>
    </form>
  );
}
