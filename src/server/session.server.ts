import { auth } from "./auth.server.ts"

export type Session = typeof auth.$Infer.Session

/** The user and session of a request, or null when nobody is signed in. */
export function getSession(headers: Headers): Promise<Session | null> {
  return auth.api.getSession({ headers })
}
