import { afterAll, describe, expect, test } from "vitest"
import startEntry from "@tanstack/react-start/server-entry"
import { db } from "@/server/db.server"
import { env, getSecrets } from "@/server/env.server"
import { appOrigin } from "./support/app"

afterAll(() => db.$client.end())

const url = `${appOrigin}/api/mcp`
const { MCP_TOKEN: token } = getSecrets()
const validHeaders = {
  accept: "application/json, text/event-stream",
  authorization: `Bearer ${token}`,
  "content-type": "application/json",
  // A real client always sends it; a Request built in-process has none.
  host: new URL(appOrigin).host,
}

/** Lists the tools through the complete Start request handler. */
async function listTools(change: Record<string, string | undefined> = {}) {
  const headers = new Headers(validHeaders)
  for (const [name, value] of Object.entries(change)) {
    if (value === undefined) headers.delete(name)
    else headers.set(name, value)
  }
  return startEntry.fetch(
    new Request(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    })
  )
}

describe("a valid token", () => {
  test.each([
    ["without Origin", {}],
    ["with the app's own Origin", { origin: appOrigin }],
  ])("%s reaches the MCP server", async (_, change) => {
    const response = await listTools(change)
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('"name":"stack_status"')
  })
})

describe("401 with WWW-Authenticate: Bearer", () => {
  const lastChanged = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A")

  test.each([
    ["no token", undefined],
    ["a wrong token of the same length", `Bearer ${lastChanged}`],
    ["a longer token", `Bearer ${token}A`],
    ["the token under another scheme", `Basic ${token}`],
  ])("%s", async (_, authorization) => {
    const response = await listTools({ authorization })
    expect(response.status).toBe(401)
    expect(response.headers.get("www-authenticate")).toBe("Bearer")
    expect(await response.text()).toBe("Unauthorized")
  })
})

describe("403 despite a valid token", () => {
  test.each([
    "https://evil.example",
    "null",
    // Another app on this machine.
    "http://localhost:1",
    `${appOrigin}.evil.example`,
  ])("Origin %s", async (origin) => {
    const response = await listTools({ origin })
    expect(response.status).toBe(403)
    expect(await response.text()).toBe("Origin not allowed")
  })

  test.each(["evil.example", `evil.example:${env.DEV_PORT}`, undefined])(
    "Host %s",
    async (host) => {
      // X-Forwarded-Host can be set by any client and must not help.
      const forwarded = { "x-forwarded-host": validHeaders.host }
      const response = await listTools({ ...forwarded, host })
      expect(response.status).toBe(403)
      expect(await response.text()).toBe("Host not allowed")
    }
  )
})

test("a CORS preflight is not answered with permission", async () => {
  const response = await startEntry.fetch(
    new Request(url, {
      method: "OPTIONS",
      headers: {
        host: validHeaders.host,
        origin: appOrigin,
        "access-control-request-method": "POST",
        "access-control-request-headers": "authorization",
      },
    })
  )
  expect(response.status).toBe(401)
  const names = [...response.headers.keys()]
  expect(names.filter((name) => name.startsWith("access-control-"))).toEqual([])
})
