import { inArray } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, test } from "vitest"
import { user } from "@/server/auth-schema"
import { db } from "@/server/db.server"
import {
  appOrigin,
  cookieFrom,
  newClientAddress,
  newCredentials,
  requestAuth,
} from "./support/app"

const foreignOrigin = "https://evil.example"
const existing = newCredentials()
const created = newCredentials()
const rejected = newCredentials()

beforeAll(async () => {
  const response = await requestAuth("/sign-up/email", {
    body: { name: "Existing User", ...existing },
  })
  expect(response.status).toBe(200)
})

afterAll(async () => {
  const emails = [existing.email, created.email, rejected.email]
  await db.delete(user).where(inArray(user.email, emails))
  await db.$client.end()
})

test("signs up, signs in and reads the session over HTTP", async () => {
  const signUp = await requestAuth("/sign-up/email", {
    body: { name: "New User", ...created },
  })
  expect(signUp.status).toBe(200)

  const signIn = await requestAuth("/sign-in/email", { body: created })
  expect(signIn.status).toBe(200)

  const session = await requestAuth("/get-session", {
    headers: { cookie: cookieFrom(signIn) },
  })
  expect(session.status).toBe(200)
  expect(await session.json()).toMatchObject({ user: { email: created.email } })
})

test("rejects a wrong password and sets no cookie", async () => {
  const response = await requestAuth("/sign-in/email", {
    body: { ...existing, password: "wrong-password" },
  })
  expect(response.status).toBe(401)
  expect(response.headers.getSetCookie()).toEqual([])
})

test("sets the session cookie HttpOnly, SameSite=Lax and for 7 days", async () => {
  const response = await requestAuth("/sign-in/email", { body: existing })
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("better-auth.session_token="))
  const attributes = cookie?.split("; ").slice(1)
  expect(attributes).toEqual(
    expect.arrayContaining([
      "HttpOnly",
      "SameSite=Lax",
      "Path=/",
      `Max-Age=${7 * 24 * 60 * 60}`,
    ])
  )
})

describe("a foreign Origin is rejected", () => {
  test("on sign-in without cookies", async () => {
    const response = await requestAuth("/sign-in/email", {
      body: existing,
      headers: { origin: foreignOrigin },
    })
    expect(response.status).toBe(403)
    expect(response.headers.getSetCookie()).toEqual([])
  })

  test("on sign-up, and no user is created", async () => {
    const response = await requestAuth("/sign-up/email", {
      body: { name: "Rejected User", ...rejected },
      headers: { origin: foreignOrigin },
    })
    expect(response.status).toBe(403)
    const rows = await db
      .select()
      .from(user)
      .where(inArray(user.email, [rejected.email]))
    expect(rows).toEqual([])
  })

  test("on sign-out with a session, which stays valid", async () => {
    const signIn = await requestAuth("/sign-in/email", { body: existing })
    const cookie = cookieFrom(signIn)

    const foreign = await requestAuth("/sign-out", {
      body: {},
      headers: { cookie, origin: foreignOrigin },
    })
    expect(foreign.status).toBe(403)
    const session = await requestAuth("/get-session", { headers: { cookie } })
    expect(await session.json()).toMatchObject({
      user: { email: existing.email },
    })

    // The same request from the app itself works.
    const own = await requestAuth("/sign-out", {
      body: {},
      headers: { cookie, origin: appOrigin },
    })
    expect(own.status).toBe(200)
    const after = await requestAuth("/get-session", { headers: { cookie } })
    expect(await after.json()).toBeNull()
  })
})

test("limits sign-in per connection, whatever address the client claims", async () => {
  const clientAddress = newClientAddress()
  const statuses: Array<number> = []
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await requestAuth("/sign-in/email", {
      body: { ...existing, password: "wrong-password" },
      headers: {
        "x-forwarded-for": `198.51.100.${attempt}`,
        "x-client-ip": `198.51.100.${attempt}`,
      },
      clientAddress,
    })
    statuses.push(response.status)
  }
  expect(statuses).toEqual([401, 401, 401, 429])
})
