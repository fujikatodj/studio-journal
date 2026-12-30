import { spawnSync } from "node:child_process"
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, dirname, join, resolve } from "node:path"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

// Runs the scripts in a copy of the repository layout, with a stub in place of
// the Infisical CLI: nothing here contacts Infisical.

const repository = resolve(import.meta.dirname, "../..")
const names = ["BETTER_AUTH_SECRET", "MCP_TOKEN"]

/** What the stub starts with, and what it recorded. */
interface Stub {
  store: Record<string, string>
  calls: Array<Array<string>>
  /** Makes this subcommand fail, and quote its input as the real CLI can. */
  fail?: string
}

// Reads `--file` itself, as the CLI does, so /dev/stdin has to work.
const stubSource = `#!${process.execPath}
const { readFileSync, writeFileSync } = require("node:fs")
const { spawnSync } = require("node:child_process")
const stateFile = process.env.STUB_STATE
const state = JSON.parse(readFileSync(stateFile, "utf8"))
const args = process.argv.slice(2)
const save = () => writeFileSync(stateFile, JSON.stringify(state))
state.calls.push(args)
save()
if (args[0] === "run") {
  if (state.fail === "run") process.exit(1)
  const [command, ...rest] = args.slice(args.indexOf("--") + 1)
  const env = { ...process.env, ...state.store }
  process.exit(spawnSync(command, rest, { env, stdio: "inherit" }).status)
}
const file = args.find((arg) => arg.startsWith("--file=")).slice(7)
const input = readFileSync(file, "utf8")
if (state.fail === "secrets") {
  console.error("invalid input: " + input)
  process.exit(1)
}
for (const line of input.trim().split("\\n")) {
  const at = line.indexOf("=")
  state.store[line.slice(0, at)] = line.slice(at + 1)
}
save()
console.log(input)
`

let root: string
let stateFile: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "secrets-"))
  stateFile = join(root, "state.json")
  cpSync(join(repository, "scripts"), join(root, "scripts"), {
    recursive: true,
  })
  mkdirSync(join(root, "bin"))
  writeFileSync(join(root, "bin/infisical"), stubSource)
  chmodSync(join(root, "bin/infisical"), 0o755)
  setStub({})
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

function setStub(state: Partial<Stub>) {
  writeFileSync(stateFile, JSON.stringify({ store: {}, calls: [], ...state }))
}

const readStub = () => JSON.parse(readFileSync(stateFile, "utf8")) as Stub

const link = () => writeFileSync(join(root, ".infisical.json"), "{}")

/** Runs a script with only these variables, so none of the test run leaks in. */
function run(
  script: string,
  args: Array<string>,
  variables: Record<string, string> = {}
) {
  const path = [join(root, "bin"), dirname(process.execPath), "/usr/bin:/bin"]
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [join(root, "scripts", script), ...args],
    {
      cwd: root,
      encoding: "utf8",
      env: { PATH: path.join(delimiter), STUB_STATE: stateFile, ...variables },
    }
  )
  return { status, output: stdout + stderr }
}

const marker = (name: string, source: string) =>
  `marker-${source}-${name}`.padEnd(40, "x")
const markers = (source: string) =>
  Object.fromEntries(names.map((name) => [name, marker(name, source)]))

describe("with-secrets", () => {
  /** Writes what the command received to a file, so that no output has it. */
  const receive = `require("node:fs").writeFileSync("received.json",
    JSON.stringify({ args: process.argv.slice(1), env: process.env }))`
  const command = [process.execPath, "-e", receive, "one", "two words"]

  function received() {
    const text = readFileSync(join(root, "received.json"), "utf8")
    const { args, env } = JSON.parse(text) as {
      args: Array<string>
      env: Record<string, string>
    }
    return { args, secrets: names.map((name) => env[name]) }
  }

  const from = (source: string) => ({
    args: ["one", "two words"],
    secrets: names.map((name) => marker(name, source)),
  })

  test("runs directly when both secrets are set", () => {
    link()
    const { status, output } = run("with-secrets.ts", command, markers("shell"))
    expect(status).toBe(0)
    expect(received()).toEqual(from("shell"))
    expect(readStub().calls).toEqual([])
    expect(output).toBe("")
  })

  test("takes the secrets of a .env as set", () => {
    const lines = names.map((name) => `${name}=${marker(name, "file")}`)
    writeFileSync(join(root, ".env"), lines.join("\n"))
    expect(run("with-secrets.ts", command).status).toBe(0)
    expect(received()).toEqual(from("file"))
    expect(readStub().calls).toEqual([])
  })

  test.each([
    ["dev by default", {}, "dev"],
    ["the one in INFISICAL_ENV", { INFISICAL_ENV: "staging" }, "staging"],
  ])("goes through infisical run: %s", (_, variables, environment) => {
    link()
    setStub({ store: markers("infisical") })
    const { status, output } = run("with-secrets.ts", command, variables)
    expect(status).toBe(0)
    expect(received()).toEqual(from("infisical"))
    const flags = [`--env=${environment}`, "--silent", "--log-level=error"]
    expect(readStub().calls).toEqual([["run", ...flags, "--", ...command]])
    expect(output).toBe("")
  })

  test("one secret alone is not enough to run directly", () => {
    link()
    setStub({ store: markers("infisical") })
    const { MCP_TOKEN } = markers("shell")
    expect(run("with-secrets.ts", command, { MCP_TOKEN }).status).toBe(0)
    expect(readStub().calls).toHaveLength(1)
  })

  test("without secrets and link it stops and says what to do", () => {
    const { status, output } = run("with-secrets.ts", command)
    expect(status).toBe(1)
    expect(output).toContain("Missing: BETTER_AUTH_SECRET, MCP_TOKEN")
    expect(output).toContain("infisical init")
    expect(output).toContain("export both variables")
    expect(existsSync(join(root, "received.json"))).toBe(false)
    expect(readStub().calls).toEqual([])
  })

  test("names only the missing secret, without the value of the other", () => {
    const { MCP_TOKEN } = markers("shell")
    const { status, output } = run("with-secrets.ts", command, { MCP_TOKEN })
    expect(status).toBe(1)
    expect(output).toContain("Missing: BETTER_AUTH_SECRET.")
    expect(output).not.toContain("marker")
  })

  test("says so when the Infisical CLI is not installed", () => {
    link()
    rmSync(join(root, "bin/infisical"))
    const { status, output } = run("with-secrets.ts", command)
    expect(status).toBe(1)
    expect(output).toContain("Infisical CLI is not installed")
  })

  test("passes on the exit code and the signal of the command", () => {
    const exit = (code: string) =>
      run("with-secrets.ts", [process.execPath, "-e", code], markers("shell"))
        .status
    expect(exit("process.exit(7)")).toBe(7)
    // Null: ended by a signal.
    expect(exit("process.kill(process.pid, 'SIGTERM')")).toBeNull()
  })
})

describe("secrets:init", () => {
  test("creates both secrets, different and strong, and prints neither", () => {
    link()
    const { status, output } = run("secrets-init.ts", [])
    expect(status).toBe(0)

    const { store, calls } = readStub()
    const values = Object.values(store)
    expect(Object.keys(store).sort()).toEqual(names)
    expect(new Set(values).size).toBe(2)
    for (const value of values) {
      expect(value).toMatch(/^[\w-]{43}$/)
      expect(output).not.toContain(value)
      // Not in a process listing either.
      expect(JSON.stringify(calls)).not.toContain(value)
    }
    expect(output).toContain("BETTER_AUTH_SECRET: created")
    expect(output).toContain("MCP_TOKEN: created")
  })

  test("creates only the missing secret and keeps the other", () => {
    link()
    const MCP_TOKEN = marker("MCP_TOKEN", "infisical")
    setStub({ store: { MCP_TOKEN } })
    // A value in the shell does not count as stored in Infisical.
    const { status, output } = run("secrets-init.ts", [], markers("shell"))
    expect(status).toBe(0)
    const { store } = readStub()
    expect(store.MCP_TOKEN).toBe(MCP_TOKEN)
    expect(store.BETTER_AUTH_SECRET).toMatch(/^[\w-]{43}$/)
    expect(output).toContain("MCP_TOKEN: exists, not changed")
    expect(output).not.toContain("marker")
  })

  test("writes nothing when both exist, in the chosen environment", () => {
    link()
    setStub({ store: markers("infisical") })
    const { status, output } = run("secrets-init.ts", [], {
      INFISICAL_ENV: "staging",
    })
    expect(status).toBe(0)
    const { store, calls } = readStub()
    expect(store).toEqual(markers("infisical"))
    expect(calls).toHaveLength(1)
    expect(calls[0].slice(0, 2)).toEqual(["run", "--env=staging"])
    expect(output).not.toContain("marker")
  })

  test("refuses without .infisical.json", () => {
    const { status, output } = run("secrets-init.ts", [])
    expect(status).toBe(1)
    expect(output).toContain("Run `infisical init` first")
    expect(readStub().calls).toEqual([])
  })

  test("writes nothing when the existing secrets cannot be read", () => {
    link()
    setStub({ fail: "run" })
    const { status, output } = run("secrets-init.ts", [])
    expect(status).toBe(1)
    expect(output).toContain("nothing was changed")
    expect(readStub().calls).toHaveLength(1)
  })

  test("hides the values when the CLI quotes them in an error", () => {
    link()
    setStub({ fail: "secrets" })
    const { status, output } = run("secrets-init.ts", [])
    expect(status).toBe(1)
    expect(output).toContain("BETTER_AUTH_SECRET=[hidden]")
    expect(output).not.toMatch(/=[\w-]{43}/)
  })
})
