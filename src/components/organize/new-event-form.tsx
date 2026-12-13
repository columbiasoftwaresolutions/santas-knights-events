"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createEventAction } from "@/app/organize/actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldSet } from "@/components/ui/field";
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
            placeholder="Your club, group or name"
          />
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
      <FieldSet legend="When">
        <Field>
          <Label htmlFor="booking">How do people RSVP?</Label>
          <NativeSelect
            id="booking"
            name="booking"
            value={booking}
            onChange={(event) => setBooking(event.target.value)}
          >
            <option value="one_time">One date</option>
            <option value="each_date">Repeats, people pick dates</option>
            <option value="course">Course, one RSVP covers every date</option>
          </NativeSelect>
        </Field>
        {booking === "one_time" ? <DateFields /> : <DateListFields />}
        {/* A box sized to its answer: a number of at most five digits. */}
        <div className="max-w-40">
          <Field>
            <Label htmlFor="capacity">{booking === "each_date" ? "Spots per date" : "Spots"}</Label>
            <Input
              id="capacity"
              name="capacity"
              type="number"
              min={1}
              max={10_000}
              placeholder="No limit"
            />
          </Field>
        </div>
      </FieldSet>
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
