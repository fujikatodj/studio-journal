import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"
import { sessionMiddleware } from "@/lib/auth-middleware"
import { withInfrastructure } from "./infrastructure.server"
import { recordStackCheck } from "./stack-check.server"

// The check takes no input; anything a caller adds is rejected.
const input = z.strictObject({})

export const runStackCheck = createServerFn({ method: "POST" })
  .middleware([sessionMiddleware])
  .validator(input)
  .handler(async ({ context }) => {
    const user = context.session?.user
    const check = await withInfrastructure(
      "stack_check.failed",
      recordStackCheck
    )
    return {
      ...check,
      // Only what the page shows: the session itself contains the token.
      session: user
        ? { signedIn: true as const, user: user.name || user.email }
        : { signedIn: false as const },
    }
  })
