import { NewEventForm } from "@/components/organize/new-event-form";

// The new-event page. `organizers` are the groups the account can host as.
export function NewEventView({ organizers }: { organizers: { id: string; name: string }[] }) {
  return (
    <>
      <h1 className="type-title">New event</h1>
      <div className="mt-8 max-w-xl sm:mt-10">
        <NewEventForm organizers={organizers} />
      </div>
    </>
  );
}
