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
  selectedId,
}: {
  action: (previous: RsvpResult, data: FormData) => Promise<RsvpResult>;
  offerings: Offering[];
  eachDate: boolean;
  selectedId: string | undefined;
}) {
  const [state, submit, pending] = useActionState(action, null);
  const namePrefix = useId();
  const [names, setNames] = useState([""]);
  const [selected, setSelected] = useState<string[]>(selectedId ? [selectedId] : []);
  const choices = eachDate ? offerings.filter(({ id }) => selected.includes(id)) : offerings;
  const mayWait = choices.some(
    ({ capacity, confirmed, waitlisted }) =>
      waitlisted > 0 || (capacity !== null && capacity - confirmed < names.length),
  );
  const full =
    choices.length > 0 &&
    choices.every(({ capacity, confirmed }) => capacity !== null && confirmed >= capacity);

  if (state?.ok) {
    return (
      <div aria-live="polite">
        {state.value.some((entry) => entry.status === "waitlisted") && (
          <p className="mb-3 text-sm">
            Check My events for updates. Only confirmed attendees have a spot.
          </p>
        )}
        <ul className="divide-y divide-rule border-y border-rule">
          {state.value.map((entry) => (
            <li key={entry.registrationId} className="py-3">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-semibold wrap-anywhere">{entry.attendeeName}</span>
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
        <fieldset className="min-w-0">
          <legend className="mb-2 font-semibold">Choose one or more dates</legend>
          <div className="max-h-64 overflow-y-auto overscroll-contain border-y border-rule">
            {offerings
              .toSorted((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId))
              .map((offering) => {
                const meeting = offering.meetings[0]!;
                return (
                  <div
                    key={offering.id}
                    className="flex items-center gap-3 border-b border-rule px-3 py-3 last:border-b-0 hover:bg-accent has-checked:bg-accent"
                  >
                    <Checkbox
                      id={offering.id}
                      name="offering"
                      value={offering.id}
                      checked={selected.includes(offering.id)}
                      onCheckedChange={(checked) =>
                        setSelected((dates) =>
                          checked
                            ? [...dates, offering.id]
                            : dates.filter((id) => id !== offering.id),
                        )
                      }
                      disabled={pending}
                    />
                    <label htmlFor={offering.id} className="min-w-0 flex-1 cursor-pointer text-sm">
                      <span className="font-semibold">{longDay(meeting.day)}</span>
                      <span className="mt-1 flex flex-wrap gap-x-3">
                        <span>{timeRange(meeting.startTime, meeting.endTime)}</span>
                        <span className="text-muted-foreground">{availability(offering)}</span>
                      </span>
                    </label>
                  </div>
                );
              })}
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="offering" value={offerings[0]?.id} />
      )}

      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Enter each person attending, up to six. If you’re only bringing a child, enter just their
          name.
        </p>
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
          {names.length < 6 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setNames([...names, ""])}
              disabled={pending}
            >
              Add another attendee
            </Button>
          )}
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
      <div aria-live="polite" className="text-sm">
        {eachDate && (
          <p>
            {choices.length === 0
              ? "Choose a date to continue."
              : `${choices.length} ${choices.length === 1 ? "date" : "dates"} for ${names.length} ${names.length === 1 ? "person" : "people"}`}
          </p>
        )}
        {mayWait && (
          <p className="mt-2 border-l-2 border-primary pl-3">
            {full
              ? "These spots are full. You can join the waitlist and check My events for updates."
              : "There may be fewer spots than people in your group. Some attendees may go on the waitlist."}
          </p>
        )}
      </div>
      <FieldError>{state?.message}</FieldError>
      <Button type="submit" size="cta" disabled={pending || choices.length === 0}>
        {pending ? "Submitting…" : full ? "Join waitlist" : "RSVP"}
      </Button>
    </form>
  );
}
