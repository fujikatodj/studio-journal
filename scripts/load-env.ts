// Loads the ignored `.env` of this checkout into process.env. Import it before
// `src/server/env.server.ts` in every entry point that Node starts directly.
import { existsSync } from "node:fs"
import { resolve } from "node:path"

const envFile = resolve(import.meta.dirname, "../.env")
// loadEnvFile never overwrites variables that are already set.
if (existsSync(envFile)) process.loadEnvFile(envFile)
