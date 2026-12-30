import "./scripts/load-env.ts"
import { defineConfig } from "drizzle-kit"
import { env, postgresServer } from "./src/server/env.server.ts"

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/server/schema.ts", "./src/server/auth-schema.ts"],
  out: "./drizzle",
  dbCredentials: {
    ...postgresServer,
    database: env.DATABASE_NAME,
    ssl: false,
  },
})
