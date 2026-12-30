import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, expect, test } from "vitest"
import { auth } from "@/server/auth.server"
import { user } from "@/server/auth-schema"
import { db } from "@/server/db.server"

const email = `${randomUUID()}@example.test`
const password = randomUUID()

afterAll(async () => {
  await db.delete(user).where(eq(user.email, email))
  await db.$client.end()
})

test("Better Auth creates a user that PostgreSQL returns", async () => {
  const startedAt = Date.now()
  const signUp = await auth.api.signUpEmail({
    body: { name: "Test User", email, password },
  })

  // Through plain `pg`, so neither Drizzle nor Better Auth can vouch for itself.
  const raw = await db.$client.query(
    `select u.id, u.name, a.provider_id, a.password
       from "user" u join account a on a.user_id = u.id
      where u.email = $1`,
    [email]
  )
  expect(raw.rows).toHaveLength(1)
  expect(raw.rows[0]).toMatchObject({
    id: signUp.user.id,
    name: "Test User",
    provider_id: "credential",
  })
  expect(raw.rows[0].password).toBeTruthy()
  expect(raw.rows[0].password).not.toContain(password)

  // Through Drizzle, including the time zone round trip of the timestamp.
  const [row] = await db.select().from(user).where(eq(user.email, email))
  expect(row.id).toBe(signUp.user.id)
  expect(Math.abs(row.createdAt.getTime() - startedAt)).toBeLessThan(60_000)
})

test("Better Auth reads the user back on sign-in and from the session", async () => {
  const { headers, response } = await auth.api.signInEmail({
    body: { email, password },
    returnHeaders: true,
  })
  expect(response.user.email).toBe(email)

  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ")
  const session = await auth.api.getSession({
    headers: new Headers({ cookie }),
  })
  expect(session?.user.id).toBe(response.user.id)

  await expect(
    auth.api.signInEmail({ body: { email, password: "wrong-password" } })
  ).rejects.toMatchObject({ statusCode: 401 })
})
