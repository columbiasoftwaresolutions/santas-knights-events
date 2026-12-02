import * as React from "react"
import { cn } from "cn"

// One control with its label, help and error:
//
//   <Field>
//     <Label htmlFor="title">Title</Label>
//     <Input id="title" name="title" aria-invalid={Boolean(error)} aria-describedby="title-error" />
//     <FieldError id="title-error">{error}</FieldError>
//   </Field>
function Field({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field"
      className={cn("group/field flex w-full flex-col gap-2", className)}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

// Renders nothing without a message.
function FieldError({ className, children, ...props }: React.ComponentProps<"p">) {
  if (!children) return null
  return (
    <p
      role="alert"
      data-slot="field-error"
      className={cn("text-sm font-semibold text-destructive", className)}
      {...props}
    >
      {children}
    </p>
  )
}

export { Field, FieldDescription, FieldError }
