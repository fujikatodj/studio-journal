import { spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { resolve } from "node:path"
import { Client } from "pg"
import { afterAll, beforeAll, expect, test } from "vitest"
import { createDatabase, dropDatabase } from "../../scripts/databases.ts"
import { defaults, postgresServer } from "@/server/env.server"

const script = resolve(import.meta.dirname, "../../scripts/db-drop.ts")
const prefix = `app_template_drop_${randomBytes(4).toString("hex")}`
const [dev, testDb, bystander] = [`${prefix}_dev`, `${prefix}_test`, prefix]

function dropScript(variables: Record<string, string>, ...args: Array<string>) {
  const env = {
    ...process.env,
    DATABASE_NAME: dev,
    TEST_DATABASE_NAME: testDb,
    ...variables,
  }
  return spawnSync(process.execPath, [script, ...args], {
    env,
    encoding: "utf8",
  })
}

async function existing() {
  const client = new Client({ ...postgresServer, database: "postgres" })
  await client.connect()
  const { rows } = await client.query<{ datname: string }>(
    "SELECT datname FROM pg_database WHERE starts_with(datname, $1) ORDER BY 1",
    [prefix]
  )
  await client.end()
  return rows.map((row) => row.datname)
}

beforeAll(async () => {
  for (const name of [dev, testDb, bystander]) await createDatabase(name)
})

afterAll(async () => {
  for (const name of [dev, testDb, bystander]) await dropDatabase(name)
})

// No server listens on port 1: if a refusal ever broke, the script would fail to
// connect instead of dropping the databases that the developer works with.
const unreachable = { POSTGRES_PORT: "1" }

test.each([
  ["the default development name", { DATABASE_NAME: defaults.DATABASE_NAME }],
  [
    "the default test name",
    { TEST_DATABASE_NAME: defaults.TEST_DATABASE_NAME },
  ],
  ["a database of the server", { DATABASE_NAME: "postgres" }],
])("refuses %s", (_, variables) => {
  const { status, stderr } = dropScript({ ...variables, ...unreachable })
  expect(status).toBe(1)
  expect(stderr).toContain("Nothing dropped")
})

test("refuses an unknown argument", () => {
  const { status, stderr } = dropScript(unreachable, "--all")
  expect(status).toBe(1)
  expect(stderr).toContain("Usage")
})

test("--yes-default lets a default name through", () => {
  const variables = { DATABASE_NAME: defaults.DATABASE_NAME, ...unreachable }
  const { stderr } = dropScript(variables, "--yes-default")
  expect(stderr).toContain("ECONNREFUSED")
})

test("drops the two configured databases and no other", async () => {
  expect(await existing()).toEqual([bystander, dev, testDb])

  const first = dropScript({})
  expect(first.stderr).toBe("")
  expect(first.stdout).toContain(`${dev}: dropped`)
  expect(await existing()).toEqual([bystander])

  expect(dropScript({}).stdout).toContain(`${testDb}: does not exist`)
})
