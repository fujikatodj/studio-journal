// Runs a command that needs the secrets: `node scripts/with-secrets.ts <command>`.
// If they are set already (shell, CI, `.env`), it runs directly, otherwise
// through `infisical run`. This script only looks whether they are set;
// `src/server/env.server.ts` reads and checks them.
import "./load-env.ts"
import { spawn } from "node:child_process"
import {
  environment,
  infisicalFlags,
  isLinked,
  root,
  startError,
} from "./infisical.ts"
import { secretNames } from "./secret-names.ts"

const command = process.argv.slice(2)
const missing = secretNames.filter((name) => !process.env[name])

if (!command.length) {
  fail("Usage: node scripts/with-secrets.ts <command> [arguments]")
} else if (!missing.length) {
  run(command)
} else if (isLinked) {
  run(["infisical", "run", ...infisicalFlags, "--", ...command])
} else {
  fail(`Missing: ${missing.join(", ")}. Provide them in one of two ways:
  - Infisical: run \`infisical init\` once per clone (\`infisical login\` first if
    needed). It writes .infisical.json, which was not found. The secrets are then
    read from the environment "${environment}" on every start.
  - Or export both variables in the shell.`)
}

function run([file, ...args]: Array<string>) {
  const child = spawn(file, args, { cwd: root, stdio: "inherit" })
  // Ctrl+C reaches the child too, from the terminal: only wait for it to end.
  process.on("SIGINT", () => {})
  const signals = ["SIGTERM", "SIGHUP"] as const
  for (const signal of signals) process.on(signal, () => child.kill(signal))

  child.on("error", (error) => fail(startError(file, error)))
  child.on("exit", (code, signal) => {
    if (!signal) {
      process.exitCode = code ?? 1
      return
    }
    // End the same way as the child, so that the caller sees the signal.
    process.removeAllListeners(signal)
    process.kill(process.pid, signal)
  })
}

function fail(message: string) {
  console.error(message)
  process.exitCode = 1
}
