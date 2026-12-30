import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client"
import { eq, sql } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, test } from "vitest"
import { session, user } from "@/server/auth-schema"
import { db } from "@/server/db.server"
import { env } from "@/server/env.server"
import { mcpHandler } from "@/server/mcp.server"
import { stackChecks } from "@/server/schema"
import { runStackCheck } from "@/server/stack-check.functions"
import {
  callServerFn,
  cookieFrom,
  fetchServerFn,
  newCredentials,
  readAll,
  requestAuth,
} from "./support/app"

afterAll(() => db.$client.end())

test("runs against the test database", async () => {
  const result = await db.execute<{ name: string }>(
    sql`select current_database() as name`
  )
  expect(result.rows[0].name).toBe(env.TEST_DATABASE_NAME)
})

test("writes a row to stack_checks and reads it back", async () => {
  const [written] = await db.insert(stackChecks).values({}).returning()

  const rows = await db
    .select()
    .from(stackChecks)
    .where(eq(stackChecks.id, written.id))

  expect(rows).toEqual([written])
  expect(rows[0].createdAt).toBeInstanceOf(Date)
})

// Every test that writes to stack_checks belongs in this file: files run in
// parallel, the tests in one file do not, so the totals below are exact.
describe("runStackCheck", () => {
  const credentials = newCredentials()

  afterAll(async () => {
    await db.delete(user).where(eq(user.email, credentials.email))
  })

  const countRows = () => db.$count(stackChecks)

  async function run(cookie?: string) {
    const { outcome } = await callServerFn(
      () => runStackCheck({ data: {} }),
      cookie
    )
    if (!("value" in outcome)) throw outcome.error
    return outcome.value
  }

  test("an anonymous call inserts a row and reports not signed in", async () => {
    const before = await countRows()

    const result = await run()

    expect(result).toEqual({
      checkedAt: expect.any(Date),
      total: before + 1,
      session: { signedIn: false },
    })
    expect(await countRows()).toBe(before + 1)
  })

  test("a signed-in call reports the user and nothing else", async () => {
    const signUp = await requestAuth("/sign-up/email", {
      body: { name: "Stack User", ...credentials },
    })
    expect(signUp.status).toBe(200)

    const before = await countRows()
    const cookie = cookieFrom(signUp)

    // toEqual on the whole result: no session, no token, at any level.
    expect(await run(cookie)).toEqual({
      checkedAt: expect.any(Date),
      total: before + 1,
      session: { signedIn: true, user: "Stack User" },
    })

    // The same call as the client receives it, headers included.
    const response = await fetchServerFn(runStackCheck, cookie)
    expect(response.status).toBe(200)
    const received = await readAll(response)
    expect(received).toContain("Stack User")
    const [stored] = await db
      .select({ token: session.token, userId: session.userId })
      .from(session)
      .innerJoin(user, eq(user.id, session.userId))
      .where(eq(user.email, credentials.email))
    expect(cookie).toContain(stored.token)
    for (const secret of [stored.token, stored.userId, credentials.email]) {
      expect(received).not.toContain(secret)
    }
    expect(received).not.toMatch(/token/i)
  })

  test("the total rises by exactly one per call", async () => {
    const before = await countRows()

    const first = await run()
    const second = await run()

    expect([first.total, second.total]).toEqual([before + 1, before + 2])
  })

  test("parallel calls get different totals", async () => {
    const before = await countRows()

    const results = await Promise.all(Array.from({ length: 8 }, () => run()))

    const totals = results.map((result) => result.total).sort((a, b) => a - b)
    expect(totals).toEqual(Array.from({ length: 8 }, (_, i) => before + i + 1))
  })

  test("rejects unexpected input and inserts nothing", async () => {
    const before = await countRows()

    const { outcome } = await callServerFn(() =>
      runStackCheck({ data: { unexpected: true } as never })
    )

    expect(outcome).toEqual({ error: expect.any(Error) })
    expect(String("error" in outcome && outcome.error)).toContain("unexpected")
    expect(await countRows()).toBe(before)
  })
})

// The SDK's own client against the handler, without the route and its guard;
// those are covered in mcp-http.test.ts.
describe("MCP tool stack_status", () => {
  const client = new Client(
    { name: "integration-test", version: "1.0.0" },
    { versionNegotiation: { mode: "auto" } }
  )

  beforeAll(() =>
    client.connect(
      new StreamableHTTPClientTransport(new URL("http://test.local/api/mcp"), {
        fetch: (url, init) => mcpHandler.fetch(new Request(url, init)),
      })
    )
  )
  afterAll(() => client.close())

  async function callStackStatus() {
    const result = await client.callTool({ name: "stack_status" })
    expect(result.isError).toBeFalsy()
    return result.structuredContent as {
      databaseTime: string
      totalChecks: number
    }
  }

  test("is the only tool, read-only, with a typed output", async () => {
    const { tools } = await client.listTools()
    expect(tools).toEqual([
      expect.objectContaining({
        name: "stack_status",
        annotations: { readOnlyHint: true, openWorldHint: false },
        outputSchema: expect.objectContaining({
          required: ["databaseTime", "totalChecks"],
        }),
      }),
    ])
  })

  test("returns the database time", async () => {
    const readClock = async () => {
      const { rows } = await db.execute<{ ms: string }>(
        sql`select extract(epoch from now()) * 1000 as ms`
      )
      return Number(rows[0].ms)
    }
    const before = await readClock()
    const { databaseTime } = await callStackStatus()
    const after = await readClock()

    // The tool reports whole milliseconds.
    expect(Date.parse(databaseTime)).toBeGreaterThanOrEqual(Math.floor(before))
    expect(Date.parse(databaseTime)).toBeLessThanOrEqual(after)
  })

  test("counts the rows and adds none", async () => {
    const before = await db.$count(stackChecks)
    expect((await callStackStatus()).totalChecks).toBe(before)

    await db.insert(stackChecks).values([{}, {}])

    expect((await callStackStatus()).totalChecks).toBe(before + 2)
    expect(await db.$count(stackChecks)).toBe(before + 2)
  })
})
