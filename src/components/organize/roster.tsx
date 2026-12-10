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

// `empty` is the sentence shown when the group has nobody in it.
function Group({ title, people, empty }: { title: string; people: Person[]; empty: string }) {
  return (
    <section className="mt-10 sm:mt-12">
      <h2 className="border-t-2 border-ink pt-4 type-heading">
        {title} <span className="text-muted-foreground">{people.length}</span>
      </h2>
      {people.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        // Rows are 64px with a 40px button: a thumb's height, and no taller, so a queue stays on
        // one screen.
        <ul className="mt-2 divide-y divide-rule border-b border-rule">
          {people.map((person) => (
            <li
              key={person.registrationId}
              className="flex items-center justify-between gap-3 py-3"
            >
              <span className="min-w-0 break-words">
                <span className="font-semibold">{person.name}</span>
                {person.walkIn && <span className="text-sm text-muted-foreground"> · Walk-in</span>}
                {person.checkedIn && (
                  <span className="text-sm font-semibold text-green"> · Checked in</span>
                )}
              </span>
              {person.status === "confirmed" && (
                // Ink, not red: a red button on every row would be a wall of red.
                <ActionForm
                  action={person.toggle}
                  submit={person.checkedIn ? "Undo" : "Check in"}
                  label={
                    person.checkedIn ? `Undo check-in of ${person.name}` : `Check in ${person.name}`
                  }
                  variant={person.checkedIn ? "outline" : "ink"}
                  size="lg"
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
  const empty = wanted ? "No one by that name." : "No one yet.";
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
      <Group
        title="Confirmed"
        people={found.filter((person) => person.status === "confirmed")}
        empty={empty}
      />
      <Group
        title="Waitlisted"
        people={found.filter((person) => person.status === "waitlisted")}
        empty={empty}
      />
    </>
  );
}
