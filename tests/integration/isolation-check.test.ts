import { spawnSync } from "node:child_process"
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"

// Runs in a folder of its own, so the `.env` of this checkout plays no part.
// `docker compose config` reads files only: nothing is started or connected to.

const repository = resolve(import.meta.dirname, "../..")

// Spelled as in the script: a copy inherits this test and may rename everything.
const templateProject = ["app", "template"].join("-")
const templateDatabase = ["app", "template"].join("_")
const templatePort = String(55_440)

let root: string

/**
 * A copy after the rename step, done as bluntly as possible: in every file, the
 * script included. In a copy that was renamed before, it keeps the names it has.
 */
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "isolation-check-"))
  symlinkSync(join(repository, "node_modules"), join(root, "node_modules"))
  for (const path of [
    "compose.yaml",
    "package.json",
    "scripts/isolation-check.ts",
    "scripts/load-env.ts",
    "src/server/env.server.ts",
  ]) {
    const text = readFileSync(join(repository, path), "utf8")
      .replaceAll(templateProject, "unique-copy")
      .replaceAll(templateDatabase, "unique_copy")
      .replaceAll(templatePort, "55998")
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

function check(variables: Record<string, string> = {}) {
  const { PATH = "", HOME = "" } = process.env
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [join(root, "scripts/isolation-check.ts")],
    { env: { PATH, HOME, ...variables }, encoding: "utf8" }
  )
  const output = stdout + stderr
  const problems = [...output.matchAll(/^FAIL (.*)$/gm)].map(([, text]) => text)
  return { status, output, problems }
}

/** Changes compose.yaml; the text must be there. */
function editCompose(from: string | RegExp, to: string) {
  const file = join(root, "compose.yaml")
  const text = readFileSync(file, "utf8")
  const changed = text.replace(from, () => to)
  expect(changed).not.toBe(text)
  writeFileSync(file, changed)
}

test("a copy with names and a port of its own passes", () => {
  const { status, output, problems } = check()
  expect(output).not.toContain(templateProject)
  expect(output).not.toContain(templatePort)
  expect(output).toContain("isolation:check passed")
  expect(problems).toEqual([])
  expect(status).toBe(0)
})

test("the project of the template fails", () => {
  // With another volume, so only the project is wrong.
  editCompose(/^ {2}pgdata:$/m, "  pgdata:\n    name: unique-copy_pgdata")
  const { status, problems } = check({ COMPOSE_PROJECT_NAME: templateProject })
  expect(problems).toEqual(["the Compose project is the template's"])
  expect(status).toBe(1)
})

test("the volume of the template fails", () => {
  const volume = `${templateProject}_pgdata`
  editCompose(/^ {2}pgdata:$/m, `  pgdata:\n    name: ${volume}`)
  const { status, problems } = check()
  expect(problems).toEqual(["the volume is the template's"])
  expect(status).toBe(1)
})

test("the port of the template fails", () => {
  const { status, problems } = check({ POSTGRES_PORT: templatePort })
  expect(problems).toEqual(["the published port is the template's"])
  expect(status).toBe(1)
})

test("another host fails, from the shell and from .env", () => {
  const fromShell = check({ POSTGRES_HOST: "db.example.test" })
  expect(fromShell.output).toContain("Scripts connect to  db.example.test:")
  expect(fromShell.problems).toContain("POSTGRES_HOST must be 127.0.0.1")
  expect(fromShell.status).toBe(1)

  writeFileSync(join(root, ".env"), "POSTGRES_HOST=db.example.test\n")
  const fromFile = check()
  expect(fromFile.problems).toContain("POSTGRES_HOST must be 127.0.0.1")
  expect(fromFile.status).toBe(1)
})

test("another port than Compose publishes fails", () => {
  editCompose(/\$\{POSTGRES_PORT:-\d+\}/, "55999")
  const { status, problems } = check()
  expect(problems).toEqual([
    "the scripts would use another PostgreSQL than Compose starts",
  ])
  expect(status).toBe(1)
})

test("the password is not shown", () => {
  const { output } = check({ POSTGRES_PASSWORD: "not-to-be-printed" })
  expect(output).toContain("isolation:check passed")
  expect(output).not.toContain("not-to-be-printed")
})

test("a failure of Compose does not show what it quotes from .env", () => {
  writeFileSync(join(root, ".env"), 'POSTGRES_PASSWORD="not-to-be-printed\n')
  // Compose itself does quote it; otherwise this test would prove nothing.
  const compose = spawnSync("docker", ["compose", "config"], {
    cwd: root,
    encoding: "utf8",
  })
  expect(compose.stderr).toContain("not-to-be-printed")

  const { status, output, problems } = check()
  expect(output).not.toContain("not-to-be-printed")
  expect(problems[0]).toContain("docker compose config failed")
  expect(output).toContain("a quote that is not closed")
  expect(status).toBe(1)
})
