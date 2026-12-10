import { NewEventForm } from "@/components/organize/new-event-form";

// The new-event page. `organizers` are the groups the account can host as.
export function NewEventView({ organizers }: { organizers: { id: string; name: string }[] }) {
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">New event</h1>
      <div className="mt-8">
        <NewEventForm organizers={organizers} />
      </div>
    </>
  );
}
