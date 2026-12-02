"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createEventAction } from "@/app/organize/actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

import { ActionForm } from "./action-form";
import { DateFields, DateListFields } from "./date-fields";
import { EventFields } from "./event-fields";

interface Organizer {
  id: string;
  name: string;
}

function NewEventFields({ organizers }: { organizers: Organizer[] }) {
  const [booking, setBooking] = useState("one_time");
  return (
    <ActionForm action={createEventAction} submit="Save as draft">
      {organizers.length === 0 ? (
        <Field>
          <Label htmlFor="host">Who is hosting?</Label>
          <Input
            id="host"
            name="host"
            required
            maxLength={80}
            autoComplete="organization"
            aria-describedby="host-help"
          />
          <FieldDescription id="host-help">
            The name people see on the event: your club, group or your own name.
          </FieldDescription>
        </Field>
      ) : (
        <Field>
          <Label htmlFor="orgId">Who is hosting?</Label>
          <NativeSelect id="orgId" name="orgId" required>
            {organizers.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <EventFields />
      <Field>
        <Label htmlFor="booking">How do people sign up?</Label>
        <NativeSelect
          id="booking"
          name="booking"
          value={booking}
          onChange={(event) => setBooking(event.target.value)}
        >
          <option value="one_time">One time</option>
          <option value="each_date">Repeats, people choose dates</option>
          <option value="course">Course, one sign-up covers every date</option>
        </NativeSelect>
      </Field>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-heading text-lg font-bold">
          {booking === "one_time" ? "Date" : "Dates"}
        </legend>
        {booking === "one_time" ? <DateFields /> : <DateListFields />}
      </fieldset>
      <Field>
        <Label htmlFor="capacity">Capacity</Label>
        <Input
          id="capacity"
          name="capacity"
          type="number"
          min={1}
          max={10_000}
          aria-describedby="capacity-help"
        />
        <FieldDescription id="capacity-help">
          {booking === "each_date" ? "For each date. " : ""}Leave empty for no limit.
        </FieldDescription>
      </Field>
      <Label>
        <Checkbox name="free" required />
        This event is free to attend
      </Label>
    </ActionForm>
  );
}

// A page visited before keeps its state. The key makes each new visit start empty, and going back
// to a half-filled form still finds it.
export function NewEventForm({ organizers }: { organizers: Organizer[] }) {
  const { bfcacheId } = useRouter();
  return <NewEventFields key={bfcacheId} organizers={organizers} />;
}
