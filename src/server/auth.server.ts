import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2"
import { betterAuth } from "better-auth"
import { tanstackStartCookies } from "better-auth/tanstack-start"
import * as authSchema from "./auth-schema.ts"
import { db } from "./db.server.ts"
import { appOrigins, getSecrets } from "./env.server.ts"
import { authLogger } from "./log.server.ts"

/** Set by the auth route from the connection, never taken from the client. */
export const CLIENT_IP_HEADER = "x-client-ip"

// The defaults that stay as they are are listed in DECISIONS.md, "Auth".
export const auth = betterAuth({
  baseURL: appOrigins[0],
  trustedOrigins: appOrigins,
  secret: getSecrets().BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  emailAndPassword: { enabled: true },
  // The default logger prints whole exceptions, with SQL and possibly values.
  logger: authLogger,
  // Otherwise the router of Better Auth prints unexpected exceptions itself, past
  // the logger. The auth route catches them.
  onAPIError: { throw: true },
  // The default is on only in production.
  rateLimit: { enabled: true },
  advanced: {
    // The defaults, spelled out: when they are not set, Better Auth turns the
    // origin check off under NODE_ENV=test, and the tests would prove nothing.
    disableCSRFCheck: false,
    disableOriginCheck: false,
    // The default, X-Forwarded-For, can be set by any client and would let it
    // escape the rate limit.
    ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
  },
  // Must stay the last plugin.
  plugins: [tanstackStartCookies()],
})
