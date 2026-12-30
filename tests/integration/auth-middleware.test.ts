import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, test } from "vitest"
import { UnauthenticatedError, isUnauthenticatedError } from "@/lib/auth-error"
import { session, user } from "@/server/auth-schema"
import { db } from "@/server/db.server"
import {
  callServerFn,
  appOrigin,
  cookieFrom,
  fetchServerFn,
  newCredentials,
  requestAuth,
} from "./support/app"
import { readOptionalUserId, readUserId } from "./support/guarded.functions"

const credentials = newCredentials()
let userId: string
let cookie: string

beforeAll(async () => {
  const response = await requestAuth("/sign-up/email", {
    body: { name: "Test User", ...credentials },
  })
  expect(response.status).toBe(200)
  userId = (await response.json()).user.id
  cookie = cookieFrom(response)
})

afterAll(async () => {
  await db.delete(user).where(eq(user.email, credentials.email))
  await db.$client.end()
})

/** Keeps the format and changes the first character of the signature. */
function tamperSignature(value: string): string {
  return value.replace(/\.([^.=;]+)=([^.;]+)\.(.)/, (_, name, token, first) => {
    return `.${name}=${token}.${first === "A" ? "B" : "A"}`
  })
}

async function expectRejected(cookieHeader?: string) {
  const { outcome, status } = await callServerFn(readUserId, cookieHeader)
  expect(outcome).toEqual({ error: expect.any(UnauthenticatedError) })
  expect(isUnauthenticatedError("error" in outcome && outcome.error)).toBe(true)
  expect(status).toBe(401)
}

test("authMiddleware lets a signed-in call through with its user", async () => {
  const { outcome, status } = await callServerFn(readUserId, cookie)
  expect(outcome).toEqual({ value: userId })
  expect(status).toBe(200)
})

test("authMiddleware rejects an anonymous call", async () => {
  await expectRejected()
})

test("authMiddleware rejects a cookie with a tampered signature", async () => {
  const tampered = tamperSignature(cookie)
  expect(tampered).not.toBe(cookie)
  await expectRejected(tampered)
})

test("authMiddleware rejects a made-up session cookie", async () => {
  await expectRejected("better-auth.session_token=made-up.signature")
})

test("a rejected call answers 401 over HTTP", async () => {
  const response = await fetchServerFn(readUserId)
  expect(response.status).toBe(401)
  expect(await response.text()).toContain("UNAUTHENTICATED")
})

describe("a session that was valid", () => {
  /** A session of its own, checked to be accepted before it is ended. */
  async function signIn(): Promise<string> {
    const response = await requestAuth("/sign-in/email", { body: credentials })
    const own = cookieFrom(response)
    const { outcome } = await callServerFn(readUserId, own)
    expect(outcome).toEqual({ value: userId })
    return own
  }

  const tokenOf = (own: string) => /session_token=([^.;]+)/.exec(own)![1]

  test("is rejected once it has expired", async () => {
    const own = await signIn()
    const expired = await db
      .update(session)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(session.token, tokenOf(own)))
      .returning()
    expect(expired).toHaveLength(1)

    await expectRejected(own)
  })

  test("is rejected once it was revoked, although the cookie is kept", async () => {
    const own = await signIn()
    const revoked = await requestAuth("/revoke-session", {
      body: { token: tokenOf(own) },
      headers: { cookie: own, origin: appOrigin },
    })
    expect(revoked.status).toBe(200)

    await expectRejected(own)
  })
})

test("sessionMiddleware reads the session if there is one", async () => {
  const signedIn = await callServerFn(readOptionalUserId, cookie)
  expect(signedIn).toEqual({ outcome: { value: userId }, status: 200 })

  const anonymous = await callServerFn(readOptionalUserId)
  expect(anonymous).toEqual({ outcome: { value: null }, status: 200 })

  const tampered = await callServerFn(
    readOptionalUserId,
    tamperSignature(cookie)
  )
  expect(tampered).toEqual({ outcome: { value: null }, status: 200 })
})
