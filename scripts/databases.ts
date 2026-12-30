import { Client } from "pg"
import { postgresServer } from "../src/server/env.server.ts"

/** Creates a database unless it exists; returns whether it was created. */
export async function createDatabase(name: string): Promise<boolean> {
  // `postgres` always exists, whatever the project databases are called.
  const client = new Client({ ...postgresServer, database: "postgres" })
  await client.connect()
  try {
    const found = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name]
    )
    if (found.rowCount) return false
    await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`)
    return true
  } finally {
    await client.end()
  }
}

/** Drops a database if it exists; returns whether it did. Fails while in use. */
export async function dropDatabase(name: string): Promise<boolean> {
  const client = new Client({ ...postgresServer, database: "postgres" })
  await client.connect()
  try {
    const found = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name]
    )
    if (!found.rowCount) return false
    await client.query(`DROP DATABASE ${client.escapeIdentifier(name)}`)
    return true
  } finally {
    await client.end()
  }
}
