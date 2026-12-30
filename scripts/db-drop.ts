// Drops the development and the test database configured for this checkout, and
// no other one: `pnpm db:drop`. The default names belong to the main checkout,
// so they need `--yes-default`.
import "./load-env.ts"
import { defaults, env } from "../src/server/env.server.ts"
import { dropDatabase } from "./databases.ts"

const args = process.argv.slice(2)
const names = [...new Set([env.DATABASE_NAME, env.TEST_DATABASE_NAME])]
const defaultNames = [defaults.DATABASE_NAME, defaults.TEST_DATABASE_NAME]
const serverNames = ["postgres", "template0", "template1"]

function refusal(): string | undefined {
  if (args.some((arg) => arg !== "--yes-default")) {
    return "Usage: pnpm db:drop [--yes-default]"
  }
  const system = names.filter((name) => serverNames.includes(name))
  if (system.length) return `${system.join(", ")} belongs to the server`
  const shared = names.filter((name) => defaultNames.includes(name))
  if (shared.length && !args.includes("--yes-default")) {
    return `${shared.join(", ")}: default name, used by every checkout without its own. Pass --yes-default to drop it`
  }
}

// Checked for both names first: a refusal drops nothing.
const reason = refusal()
if (reason) {
  console.error(`Nothing dropped. ${reason}`)
  process.exitCode = 1
} else {
  for (const name of names) {
    const dropped = await dropDatabase(name)
    console.log(`${name}: ${dropped ? "dropped" : "does not exist"}`)
  }
}
