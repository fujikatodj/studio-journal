// Server functions as an app would write them, one per middleware.
import { createServerFn } from "@tanstack/react-start"
import { authMiddleware, sessionMiddleware } from "@/lib/auth-middleware"

export const readUserId = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(({ context }) => context.session.user.id)

export const readOptionalUserId = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(({ context }) => context.session?.user.id ?? null)
