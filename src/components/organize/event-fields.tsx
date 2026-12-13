import { Field, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { ACTIVITIES, type EventPage } from "@/lib/events/schema";
import { BOROUGHS } from "@/lib/listings/schema";

type Details = Pick<
  EventPage,
  | "title"
  | "activity"
  | "description"
  | "venue"
  | "address"
  | "city"
  | "borough"
  | "ages"
  | "whatToBring"
>;

// The details of an event, for both creating and editing.
export function EventFields({ event }: { event?: Details }) {
  return (
    <>
      <FieldSet legend="Event">
        <Field>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required maxLength={120} defaultValue={event?.title} />
        </Field>
        <Field>
          <Label htmlFor="activity">Activity</Label>
          <NativeSelect
            id="activity"
            name="activity"
            required
            defaultValue={event?.activity ?? "Martial arts"}
          >
            {ACTIVITIES.map((activity) => (
              <option key={activity}>{activity}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            maxLength={5000}
            defaultValue={event?.description}
          />
        </Field>
        <Field>
          <Label htmlFor="ages">Ages</Label>
          <Input
            id="ages"
            name="ages"
            maxLength={80}
            placeholder="e.g. Ages 8–12 with a parent"
            defaultValue={event?.ages ?? ""}
          />
        </Field>
        <Field>
          <Label htmlFor="whatToBring">What to bring</Label>
          <Input
            id="whatToBring"
            name="whatToBring"
            maxLength={300}
            defaultValue={event?.whatToBring ?? ""}
          />
        </Field>
      </FieldSet>
      <FieldSet legend="Place">
        <Field>
          <Label htmlFor="venue">Venue</Label>
          <Input id="venue" name="venue" required maxLength={160} defaultValue={event?.venue} />
        </Field>
        <Field>
          <Label htmlFor="address">Street address</Label>
          <Input id="address" name="address" maxLength={200} defaultValue={event?.address ?? ""} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <Label htmlFor="city">City</Label>
            <Input id="city" name="city" maxLength={80} defaultValue={event?.city ?? ""} />
          </Field>
          <Field>
            <Label htmlFor="borough">Borough</Label>
            <NativeSelect id="borough" name="borough" defaultValue={event?.borough ?? ""}>
              <option value="">None</option>
              {BOROUGHS.map((borough) => (
                <option key={borough}>{borough}</option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      </FieldSet>
    </>
  );
}
