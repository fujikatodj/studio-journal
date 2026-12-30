import { count, sql } from "drizzle-orm"
import { db } from "./db.server.ts"
import { stackChecks } from "./schema.ts"

/** Writes one check and returns its database time and the number of checks. */
export function recordStackCheck(): Promise<{
  checkedAt: Date
  total: number
}> {
  return db.transaction(async (tx) => {
    // Held until commit: without it, parallel calls count without each other's
    // uncommitted rows and report the same total.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('stack_checks'))`
    )
    const [row] = await tx
      .insert(stackChecks)
      .values({})
      .returning({ checkedAt: stackChecks.createdAt })
    const total = await tx.$count(stackChecks)
    return { checkedAt: row.checkedAt, total }
  })
}

/** Reads the database time and the number of checks without writing a row. */
export async function readStackStatus(): Promise<{
  databaseTime: Date
  total: number
}> {
  const [status] = await db
    .select({
      databaseTime: sql`now()`.mapWith(stackChecks.createdAt),
      total: count(),
    })
    .from(stackChecks)
  return status
}
