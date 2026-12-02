"use client";

import { useState } from "react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RosterEntry } from "@/lib/events/schema";

import { ActionForm, type FormState } from "./action-form";

type Person = Pick<RosterEntry, "registrationId" | "name" | "status" | "walkIn" | "checkedIn"> & {
  // Checks in, or undoes it.
  toggle: () => Promise<FormState>;
};

function Group({ title, people }: { title: string; people: Person[] }) {
  return (
    <section className="mt-8">
      <h2 className="border-b-2 border-ink pb-2 font-heading text-2xl font-bold">
        {title} <span className="font-normal text-muted-foreground">{people.length}</span>
      </h2>
      {people.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">Nobody here.</p>
      ) : (
        <ul className="divide-y divide-rule border-b border-rule">
          {people.map((person) => (
            <li
              key={person.registrationId}
              className="flex items-center justify-between gap-3 py-3"
            >
              <span className="min-w-0 break-words">
                <span className="font-semibold">{person.name}</span>
                {person.walkIn && <span className="text-sm text-muted-foreground"> · Walk-in</span>}
                {person.checkedIn && <span className="text-sm font-semibold"> · Checked in</span>}
              </span>
              {person.status === "confirmed" && (
                <ActionForm
                  action={person.toggle}
                  submit={person.checkedIn ? "Undo" : "Check in"}
                  label={
                    person.checkedIn ? `Undo check-in of ${person.name}` : `Check in ${person.name}`
                  }
                  variant={person.checkedIn ? "outline" : "default"}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Roster({ people }: { people: Person[] }) {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const found = people.filter((person) => person.name.toLowerCase().includes(wanted));
  return (
    <>
      <div className="mt-8">
        <Field>
          <Label htmlFor="roster-search">Find a person</Label>
          <Input
            id="roster-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </Field>
      </div>
      <Group title="Confirmed" people={found.filter((person) => person.status === "confirmed")} />
      <Group title="Waitlisted" people={found.filter((person) => person.status === "waitlisted")} />
    </>
  );
}
