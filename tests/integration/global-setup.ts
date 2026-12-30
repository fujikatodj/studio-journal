import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"
import { createDatabase } from "../../scripts/databases.ts"
import { env, postgresServer } from "../../src/server/env.server.ts"

/** Brings the test database up to the current migrations. */
export default async function setup() {
  await createDatabase(env.TEST_DATABASE_NAME)
  const client = new Pool({
    ...postgresServer,
    database: env.TEST_DATABASE_NAME,
  })
  try {
    await migrate(drizzle({ client }), { migrationsFolder: "drizzle" })
  } finally {
    await client.end()
  }
}
