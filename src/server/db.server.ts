import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import { authRelations } from "./auth-schema.ts"
import { env, postgresServer } from "./env.server.ts"
import { logFailure } from "./log.server.ts"

// The pool lives on globalThis so that hot reload does not open a new one each
// time this module is evaluated again.
const poolKey = Symbol.for("app-template.database-pool")
type PoolGlobal = typeof globalThis & { [poolKey]?: Pool }

function getPool(): Pool {
  const globalWithPool = globalThis as PoolGlobal
  if (globalWithPool[poolKey]) return globalWithPool[poolKey]

  const pool = new Pool({
    ...postgresServer,
    database: env.DATABASE_NAME,
    connectionTimeoutMillis: 3000,
  })
  // Without a listener, a dropped idle connection would end the process.
  pool.on("error", (error) => {
    logFailure("database.idle_client_failed", error)
  })
  globalWithPool[poolKey] = pool
  return pool
}

export const db = drizzle({ client: getPool(), relations: authRelations })
