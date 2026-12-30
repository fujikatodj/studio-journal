import { cn } from "@/lib/utils"

/** Page width and side padding, shared by the header, footer and sections. */
export function Container({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8", className)}
      {...props}
    />
  )
}

/** Every section of the public pages: one width, one vertical rhythm. */
export function Section({
  className,
  children,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section className={cn("py-16 lg:py-24", className)} {...props}>
      <Container>{children}</Container>
    </section>
  )
}
