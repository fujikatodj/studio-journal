import { createHmac, randomUUID } from "node:crypto"
import { inspect } from "node:util"
import { DrizzleQueryError, eq } from "drizzle-orm"
import { afterAll, afterEach, beforeEach, expect, test, vi } from "vitest"
import { InternalError } from "@/lib/internal-error"
import { session } from "@/server/auth-schema"
import { auth } from "@/server/auth.server"
import { db } from "@/server/db.server"
import { getSecrets } from "@/server/env.server"
import { mcpHandler } from "@/server/mcp.server"
import { runStackCheck } from "@/server/stack-check.functions"
import {
  callServerFn,
  fetchServerFn,
  readAll,
  requestAuth,
} from "./support/app"

// This file runs against `postgres`, the maintenance database of the server. It
// has none of the tables, so every query of the app really fails, with the SQL in
// the error. Nothing can be written there.
vi.hoisted(() => {
  process.env.DATABASE_NAME = "postgres"
})

const marker = `marker-${randomUUID()}`
const SQL = /select|insert|failed query|params|relation|stack_checks/i
const methods = ["debug", "error", "info", "log", "trace", "warn"] as const
let logged: Array<string>

beforeEach(() => {
  logged = []
  // PostgreSQL quotes values in `detail`, for example of a unique violation, and
  // Drizzle adds the bound ones with `paramsInErrors`. A missing table does
  // neither, so they are added here: every failed query carries its values.
  const query = db.$client.query.bind(db.$client) as (
    ...values: Array<unknown>
  ) => Promise<unknown>
  vi.spyOn(db.$client, "query").mockImplementation(
    (...values: Array<unknown>) =>
      query(...values).catch((error: Error) => {
        throw Object.assign(error, { detail: inspect(values) })
      })
  )
  for (const method of methods) {
    vi.spyOn(console, method).mockImplementation((...values) => {
      // inspect also shows the properties and causes of an error.
      logged.push(values.map((value) => inspect(value)).join(" "))
    })
  }
})
afterEach(() => vi.restoreAllMocks())
afterAll(() => db.$client.end())

/** A cookie with a valid signature, so that the token reaches the query. */
function signedCookie(token: string): string {
  const signature = createHmac("sha256", getSecrets().BETTER_AUTH_SECRET)
    .update(token)
    .digest("base64")
  const value = encodeURIComponent(`${token}.${signature}`)
  return `better-auth.session_token=${value}`
}

function expectCleanLog(...events: Array<string>) {
  const log = logged.join("\n")
  for (const event of events) expect(log).toContain(event)
  expect(log).not.toContain(marker)
  expect(log).not.toMatch(SQL)
}

async function expectGenericError(response: Response) {
  const received = await readAll(response)
  expect(response.status).toBe(500)
  expect(received).toContain("INTERNAL_ERROR")
  expect(received).not.toContain(marker)
  expect(received).not.toMatch(SQL)
}

test("the database fails with the bound values in the error", async () => {
  const query = db.select().from(session).where(eq(session.token, marker))
  const error = await query.catch((reason: unknown) => reason)
  expect(error).toBeInstanceOf(DrizzleQueryError)
  expect(String(error)).toMatch(SQL)
  expect(inspect(error)).toContain(marker)
})

test("a failing session lookup shows the token to nobody", async () => {
  const response = await requestAuth("/get-session", {
    headers: { cookie: signedCookie(marker) },
  })

  expect(response.status).toBe(500)
  expect(await readAll(response)).not.toContain(marker)
  expectCleanLog("auth.internal_error", "code=42P01")
})

test("a failing sign-in shows the address to nobody", async () => {
  const response = await requestAuth("/sign-in/email", {
    body: { email: `${marker}@example.test`, password: marker },
  })

  expect(response.status).toBe(500)
  expect(await readAll(response)).not.toContain(marker)
  expectCleanLog("auth.request_failed", "code=42P01")
})

test("a rejected Origin is logged without its value", async () => {
  const response = await requestAuth("/sign-in/email", {
    body: { email: `${marker}@example.test`, password: marker },
    headers: { origin: `https://${marker}.example` },
  })

  expect(response.status).toBe(403)
  expectCleanLog("auth.origin_rejected")
})

test("Better Auth messages that are not known are not printed", async () => {
  const { logger } = await auth.$context
  logger.error(`relation "${marker}" does not exist`, { marker })
  logger.warn(marker, new Error(marker))
  expectCleanLog("auth.unclassified")
  expect(logged).toHaveLength(2)
})

test("runStackCheck answers a database failure with a generic 500", async () => {
  await expectGenericError(await fetchServerFn(runStackCheck))
  expectCleanLog("stack_check.failed", "code=42P01")
})

test("runStackCheck hides bound values of a failed query", async () => {
  vi.spyOn(db, "transaction").mockRejectedValue(
    new DrizzleQueryError("select $1", [marker], new Error(marker))
  )
  await expectGenericError(await fetchServerFn(runStackCheck))
  expectCleanLog("stack_check.failed")
})

test("runStackCheck answers a failing session lookup the same way", async () => {
  const cookie = signedCookie(marker)
  await expectGenericError(await fetchServerFn(runStackCheck, cookie))
  expectCleanLog("session.lookup_failed")
})

test("a call during rendering gets the generic error too", async () => {
  const { outcome, status } = await callServerFn(() =>
    runStackCheck({ data: {} })
  )
  expect(outcome).toEqual({ error: expect.any(InternalError) })
  expect(status).toBe(500)
})

test("the MCP tool logs its failure without SQL", async () => {
  const response = await mcpHandler.fetch(
    new Request("http://test.local/api/mcp", {
      method: "POST",
      headers: {
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "stack_status", arguments: {} },
      }),
    })
  )
  const body = await response.text()
  expect(body).toContain("The database could not be read")
  expect(body).not.toMatch(SQL)
  expectCleanLog("mcp.stack_status_failed", "code=42P01")
})

test("an idle database client that fails is logged without its message", () => {
  db.$client.emit("error", new Error(marker), undefined as never)
  expectCleanLog("database.idle_client_failed")
})
