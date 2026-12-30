// The only place where server code logs a failure. An exception is never logged
// as it is: the message of a Drizzle error contains the SQL, its cause can quote
// values (`detail` of PostgreSQL), and with `paramsInErrors` it lists all bound
// ones, for example a session token.
import type { BetterAuthOptions } from "better-auth"

const MAX_CAUSES = 5

/** Error classes and codes along the cause chain; no messages, no values. */
function describeError(error: unknown): string {
  const parts: Array<string> = []
  let current = error
  for (let i = 0; i < MAX_CAUSES && current instanceof Error; i++) {
    const { name, cause } = current
    const code = "code" in current ? current.code : undefined
    // Both are identifiers by convention only, so their form is checked.
    parts.push(/^[A-Za-z]{1,40}$/.test(name) ? name : "Error")
    // SQLSTATE (42P01) or a Node.js system error (ECONNREFUSED).
    if (typeof code === "string" && /^([0-9A-Z]{5}|E[A-Z]+)$/.test(code)) {
      parts.push(`code=${code}`)
    }
    current = cause
  }
  return parts.join(" ")
}

/** Logs a stable event name with the class and code of the error, if any. */
export function logFailure(event: string, error?: unknown): void {
  console.error([event, describeError(error)].filter(Boolean).join(" "))
}

// Better Auth puts values into its messages (`Invalid origin: <origin>`) and
// passes on those of exceptions, so only the start of a message is compared and
// none is printed.
const authEvents: Array<[messageStart: string, event: string]> = [
  ["INTERNAL_SERVER_ERROR", "internal_error"],
  ["Failed to create user", "create_user_failed"],
  ["Failed to create session", "create_session_failed"],
  ["Failed to read session", "read_session_failed"],
  ["Failed to delete session", "delete_session_failed"],
  ["Invalid origin", "origin_rejected"],
  ["Invalid callbackURL", "callback_url_rejected"],
  ["Invalid redirectURL", "redirect_url_rejected"],
  ["Blocked cross-site navigation", "cross_site_login_rejected"],
  ["User not found", "sign_in_rejected"],
  ["Password not found", "sign_in_rejected"],
  ["Invalid password", "sign_in_rejected"],
  ["Rate limiting could not determine a client IP", "client_ip_unknown"],
  ["[better-auth] Warning: your BETTER_AUTH_SECRET", "weak_secret"],
]

/** The `logger` option of Better Auth. */
export const authLogger: BetterAuthOptions["logger"] = {
  log: (level, message, ...args) => {
    // Typed as a string, but Better Auth also passes an exception here.
    const values: Array<unknown> = [message, ...args]
    const known = authEvents.find(([start]) =>
      String(message).startsWith(start)
    )
    const event = `auth.${known?.[1] ?? "unclassified"}`
    const error = values.find((value) => value instanceof Error)
    const line = [event, describeError(error)].filter(Boolean).join(" ")
    if (level === "error") console.error(line)
    else if (level === "warn") console.warn(line)
    else console.log(line)
  },
}
