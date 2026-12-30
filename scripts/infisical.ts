// What `with-secrets.ts` and `secrets-init.ts` share about the Infisical CLI.
import { existsSync } from "node:fs"
import { resolve } from "node:path"

export const root = resolve(import.meta.dirname, "..")

/** Whether `infisical init` was run. The file holds the project id, no secret. */
export const isLinked = existsSync(resolve(root, ".infisical.json"))

/** The Infisical environment, for example `dev` or `staging`. */
export const environment = process.env.INFISICAL_ENV || "dev"

// The log level is fixed because the CLI also takes it from LOG_LEVEL, and at
// `debug` it logs every value it injects.
export const infisicalFlags = [
  `--env=${environment}`,
  "--silent",
  "--log-level=error",
]

export function startError(command: string, error: NodeJS.ErrnoException) {
  if (error.code !== "ENOENT") return `${command}: ${error.message}`
  return command === "infisical"
    ? "The Infisical CLI is not installed: https://infisical.com/docs/cli/overview"
    : `Command not found: ${command}`
}
