// Ports and bind address of this checkout. Precedence: shell environment, then
// `.env`, then the defaults in `src/server/env.server.ts`. Each Git worktree has
// its own ignored `.env`, so several checkouts run side by side by giving each
// one different numbers.
import "./load-env.ts"
import { env } from "../src/server/env.server.ts"

export const host = env.HOST

export const ports = {
  dev: env.DEV_PORT,
  prod: env.PROD_PORT,
}
