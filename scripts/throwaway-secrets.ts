// Gives a test run its own random secrets, so that the tests need neither
// Infisical nor `.env`. Values that are already set stay. Imported by the Vitest
// and the Playwright config; their workers and the server under test inherit
// them.
import { randomBytes } from "node:crypto"
import { secretNames } from "./secret-names.ts"

for (const name of secretNames) {
  process.env[name] ||= randomBytes(32).toString("base64url")
}
