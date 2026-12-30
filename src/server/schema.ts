import { integer, pgTable, timestamp } from "drizzle-orm/pg-core"

// One row per run of the stack check.
export const stackChecks = pgTable("stack_checks", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
