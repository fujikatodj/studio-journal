// Imported by `*.functions.ts` files, which client code imports. The compiler
// removes the `.server()` bodies and their imports from the client bundle, so
// use server modules only inside them.
import { createMiddleware } from "@tanstack/react-start"
import { setResponseStatus } from "@tanstack/react-start/server"
import { withInfrastructure } from "@/server/infrastructure.server"
import { getSession } from "@/server/session.server"
import { UnauthenticatedError } from "./auth-error"

/** Lets every call through; `context.session` is null when nobody is signed in. */
export const sessionMiddleware = createMiddleware().server(
  async ({ next, request }) => {
    const session = await withInfrastructure("session.lookup_failed", () =>
      getSession(request.headers)
    )
    return next({ context: { session } })
  }
)

/** Lets only signed-in calls through; others fail with UnauthenticatedError. */
export const authMiddleware = createMiddleware()
  .middleware([sessionMiddleware])
  .server(({ next, context: { session } }) => {
    if (!session) {
      setResponseStatus(401)
      throw new UnauthenticatedError()
    }
    return next({ context: { session } })
  })
