import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { afterEach, expect, test, vi } from "vitest"
import { defaults, env, getSecrets } from "@/server/env.server"
import { secretNames } from "../../scripts/secret-names.ts"

// The defaults live in env.server.ts. Compose cannot import them and
// `.env.example` shows them, so these tests keep the copies equal.

const read = (file: string) =>
  readFileSync(resolve(import.meta.dirname, "../..", file), "utf8")

const expected = Object.fromEntries(
  Object.entries(defaults).map(([name, value]) => [name, String(value)])
)

/** The defaults in the text of a Compose file; throws for a variable without. */
function composeDefaults(text: string): Record<string, string> {
  // Not `$$NAME`, which Compose passes on to the container.
  const variables = [...text.matchAll(/(?<!\$)\$(?:\{([^}]*)\}|\w+)/g)]
  return Object.fromEntries(
    variables.map(([whole, inner = ""]) => {
      const match = /^(\w+):-(.+)$/.exec(inner)
      if (!match) throw new Error(`${whole} has no default`)
      return [match[1], match[2]]
    })
  )
}

/** The defaults a Compose file repeats, as env.server.ts has them. */
function expectedFor(found: Record<string, string>) {
  return Object.fromEntries(
    Object.keys(found).map((name) => [name, expected[name]])
  )
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

test("compose.yaml has the defaults of the env module", () => {
  const found = composeDefaults(read("compose.yaml"))
  expect(Object.keys(found).sort()).toEqual([
    "COMPOSE_PROJECT_NAME",
    "POSTGRES_PASSWORD",
    "POSTGRES_PORT",
    "POSTGRES_USER",
  ])
  expect(found).toEqual(expectedFor(found))
})

test("the comparison notices a changed and a missing default", () => {
  const text = read("compose.yaml")
  // Taken from the defaults, so a project with another port is tested too.
  const port = `:-${defaults.POSTGRES_PORT}`
  expect(text).toContain(port)
  const other = `:-${defaults.POSTGRES_PORT + 1}`
  const changed = composeDefaults(text.replace(port, other))
  expect(changed).not.toEqual(expectedFor(changed))
  expect(() => composeDefaults(text.replace(port, ""))).toThrow(
    "${POSTGRES_PORT} has no default"
  )
})

test(".env.example shows every default, sets nothing and has no secret", () => {
  const text = read(".env.example")
  const shown = [...text.matchAll(/^# ([A-Z_]+)=(.*)$/gm)]
  const values = Object.fromEntries(
    shown.map(([, name, value]) => [name, value])
  )
  expect(values).toMatchObject(expected)
  expect(text.split("\n").filter((line) => /^[^#]/.test(line))).toEqual([])
  for (const name of secretNames) expect(values).not.toHaveProperty(name)
})

test("without any variable the env module uses the defaults", async () => {
  for (const name of Object.keys(defaults)) vi.stubEnv(name, "")
  vi.resetModules()
  const fresh = await import("@/server/env.server")
  expect(fresh.env).toMatchObject(defaults)
  // The test run itself points DATABASE_NAME at the test database.
  expect(env.DATABASE_NAME).not.toBe(fresh.env.DATABASE_NAME)
})

test("the scripts know the same secrets as the env module", () => {
  expect(Object.keys(getSecrets()).sort()).toEqual([...secretNames].sort())
})
