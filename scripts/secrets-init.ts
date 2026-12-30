// Creates the missing secrets in the linked Infisical project, once per
// environment: `pnpm secrets:init`. Existing ones are never changed, and no value
// is printed. How far a new value is exposed: DECISIONS.md, "Secrets".
import { spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import {
  environment,
  infisicalFlags,
  isLinked,
  root,
  startError,
} from "./infisical.ts"
import { secretNames } from "./secret-names.ts"

try {
  init()
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unknown error")
  process.exitCode = 1
}

function init() {
  if (!isLinked) {
    throw new Error(
      "This clone is not linked to an Infisical project (.infisical.json not found). Run `infisical init` first."
    )
  }

  const existing = findExisting()
  const missing = secretNames.filter((name) => !existing.includes(name))
  if (missing.length) create(missing)

  console.log(`Infisical environment "${environment}":`)
  for (const name of secretNames) {
    const state = missing.includes(name) ? "created" : "exists, not changed"
    console.log(`  ${name}: ${state}`)
  }
}

/**
 * The names that exist. The CLI has no command that lists names without values,
 * so a child of `infisical run` looks at its own environment and reports names.
 */
function findExisting(): Array<string> {
  // Values from the shell must not pass for values from Infisical.
  const env = { ...process.env }
  for (const name of secretNames) delete env[name]
  const reportNames =
    "console.log(JSON.stringify(process.argv.slice(1).filter((name) => name in process.env)))"

  const { error, status, stdout } = spawnSync(
    "infisical",
    [
      ...["run", ...infisicalFlags, "--"],
      ...[process.execPath, "-e", reportNames, ...secretNames],
    ],
    // The CLI may ask for a login and explains its own errors.
    { cwd: root, env, encoding: "utf8", stdio: ["inherit", "pipe", "inherit"] }
  )
  if (error) throw new Error(startError("infisical", error))
  // Without a clear answer nothing may be written: it could overwrite a secret.
  const answer = /^\[.*\]$/m.exec(stdout)
  if (status !== 0 || !answer) {
    throw new Error("Could not read the existing secrets; nothing was changed.")
  }
  return JSON.parse(answer[0]) as Array<string>
}

function create(names: Array<string>) {
  const values = names.map((name) => ({
    name,
    value: randomBytes(32).toString("base64url"),
  }))
  // Through a pipe: arguments are visible in process listings, and a file would
  // stay on disk. `cat` makes it a real pipe; Node uses a socket, which Linux
  // cannot open as /dev/stdin.
  const { error, status, stderr } = spawnSync(
    "sh",
    [
      ...["-c", 'cat | infisical "$@"', "sh"],
      ...["secrets", "set", "--file=/dev/stdin", ...infisicalFlags],
    ],
    {
      cwd: root,
      input: values.map(({ name, value }) => `${name}=${value}\n`).join(""),
      encoding: "utf8",
    }
  )
  if (error) throw new Error(startError("sh", error))
  if (status !== 0) {
    // The CLI quotes its input in some errors.
    const reason = values.reduce(
      (text, { value }) => text.replaceAll(value, "[hidden]"),
      stderr
    )
    throw new Error(`Could not store ${names.join(", ")}:\n${reason.trim()}`)
  }
}
