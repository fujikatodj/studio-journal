// Creates the development and the test database of this worktree if missing.
import "./load-env.ts"
import { env } from "../src/server/env.server.ts"
import { createDatabase } from "./databases.ts"

for (const name of [env.DATABASE_NAME, env.TEST_DATABASE_NAME]) {
  const created = await createDatabase(name)
  console.log(`${name}: ${created ? "created" : "already exists"}`)
}
