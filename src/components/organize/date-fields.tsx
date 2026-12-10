"use client";

import { useId, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_DATES, type MeetingInput } from "@/lib/events/schema";

import { longDate, timeRange } from "./format";
import { weekly } from "./weekly";

// `wide` takes the whole row on a phone, where the fields sit two to a row.
function LabelledInput({
  label,
  wide = false,
  ...props
}: ComponentProps<typeof Input> & { label: string; wide?: boolean }) {
  const id = useId();
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <Field>
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} {...props} />
      </Field>
    </div>
  );
}

// The day and times of one date, as form fields.
export function DateFields({ date }: { date?: MeetingInput }) {
  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap">
      <LabelledInput label="Date" name="day" type="date" required defaultValue={date?.day} wide />
      <LabelledInput
        label="Start"
        name="startTime"
        type="time"
        required
        defaultValue={date?.startTime}
      />
      <LabelledInput label="End" name="endTime" type="time" required defaultValue={date?.endTime} />
    </div>
  );
}

const key = (date: MeetingInput) => `${date.day}T${date.startTime}`;

// A list of dates, built a week at a time and sent as JSON in `dates`.
export function DateListFields() {
  const [first, setFirst] = useState({ day: "", startTime: "", endTime: "" });
  const [weeks, setWeeks] = useState("1");
  const [dates, setDates] = useState<MeetingInput[]>([]);
  const [error, setError] = useState<string>();

  function add() {
    const count = Number(weeks);
    if (!first.day || !first.startTime || !first.endTime) {
      return setError("Fill in the date, start and end.");
    }
    if (first.endTime <= first.startTime) return setError("The end must be after the start.");
    if (!Number.isInteger(count) || count < 1 || count > MAX_DATES) {
      return setError(`Use 1 to ${MAX_DATES} weeks.`);
    }
    setError(undefined);
    const byStart = new Map([...dates, ...weekly(first, count)].map((date) => [key(date), date]));
    return setDates([...byStart.values()].sort((a, b) => key(a).localeCompare(key(b))));
  }

  return (
    <div className="flex flex-col gap-4">
      <input type="hidden" name="dates" value={JSON.stringify(dates)} />
      <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
        <LabelledInput
          label="First date"
          type="date"
          wide
          value={first.day}
          onChange={(event) => setFirst({ ...first, day: event.target.value })}
        />
        <LabelledInput
          label="Start"
          type="time"
          value={first.startTime}
          onChange={(event) => setFirst({ ...first, startTime: event.target.value })}
        />
        <LabelledInput
          label="End"
          type="time"
          value={first.endTime}
          onChange={(event) => setFirst({ ...first, endTime: event.target.value })}
        />
        <LabelledInput
          label="Every week, for how many weeks"
          type="number"
          wide
          min={1}
          max={MAX_DATES}
          value={weeks}
          onChange={(event) => setWeeks(event.target.value)}
        />
        <div className="col-span-2">
          <Button type="button" variant="outline" onClick={add}>
            {Number(weeks) > 1 ? `Add ${weeks} dates` : "Add this date"}
          </Button>
        </div>
      </div>
      <FieldError>{error}</FieldError>
      {dates.length === 0 ? (
        <p className="text-sm text-muted-foreground">No dates added yet.</p>
      ) : (
        <ul className="divide-y divide-rule border-y border-rule" aria-label="Dates to save">
          {dates.map((date) => (
            <li key={key(date)} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>
                <span className="font-semibold">{longDate(date.day)}</span>, {timeRange(date)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                aria-label={`Remove ${longDate(date.day)}, ${timeRange(date)}`}
                onClick={() => setDates(dates.filter((other) => other !== date))}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
