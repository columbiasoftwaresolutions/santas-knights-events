import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Hanken 700, sentence case, square. The base string holds nothing a variant or a size sets, so
// buttonVariants() gives the same result on a <Link> (no class merging) as <Button> does.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border font-bold tracking-wide whitespace-nowrap transition-colors duration-150 select-none active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Red: the one primary action on a screen.
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
        // Solid ink: an action repeated down a list, where red would be a wall of red.
        ink: "border-transparent bg-ink text-background hover:bg-ink-hover active:bg-ink-hover",
        // Ink hairline on paper: every secondary action. It inks in when pointed at or pressed.
        outline:
          "border-ink bg-transparent text-foreground hover:bg-ink hover:text-background active:bg-ink active:text-background aria-expanded:bg-ink aria-expanded:text-background",
        // The outline button for the dark cover, header and footer.
        cover:
          "border-cover-foreground/60 bg-transparent text-cover-foreground hover:border-cover-foreground hover:bg-cover-foreground hover:text-cover active:border-cover-foreground active:bg-cover-foreground active:text-cover",
        // Paper on the red band that closes the home page.
        paper:
          "border-transparent bg-background text-foreground hover:bg-ink hover:text-background active:bg-ink active:text-background",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-accent active:bg-accent aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "border-transparent bg-transparent hover:bg-muted hover:text-foreground active:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground",
        // Cancelling something.
        destructive:
          "border-destructive bg-transparent text-destructive hover:bg-destructive hover:text-primary-foreground active:bg-destructive active:text-primary-foreground",
        link: "border-transparent bg-transparent text-foreground underline decoration-1 underline-offset-4 hover:decoration-2 active:decoration-2",
      },
      size: {
        // 44px, the height of an input.
        default:
          "h-11 gap-2 px-6 text-sm has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-6 gap-1 px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        // 40px: the header button and buttons inside dense rows. Smaller than default.
        lg: "h-10 gap-1.5 px-4 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        // External registration destinations can have long host names.
        destination: "min-h-11 max-w-full gap-2 px-4 py-2 text-sm",
        // 48px and full width: the one action of a form (RSVP, Sign in).
        cta: "h-12 w-full gap-2 px-6 text-base",
        // 56px: the one button on a screen used standing up (check-in).
        xl: "h-14 gap-2 px-6 text-base",
        icon: "size-8 text-sm",
        "icon-xs": "size-6 text-xs [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 text-xs",
        "icon-lg": "size-9 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
