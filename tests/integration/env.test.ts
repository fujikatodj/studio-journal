import { afterEach, describe, expect, test, vi } from "vitest"
// Loads Better Auth and the other packages behind it while the file is
// collected. They stay loaded across vi.resetModules(). Otherwise the first test
// that imports the module pays for this within its timeout, and fails on a busy
// machine.
import "@/server/auth.server"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

async function originsFor(variables: Record<string, string>) {
  const base = { DEV_PORT: "4100", PROD_PORT: "4101", HOST: "127.0.0.1" }
  const unset = {
    BETTER_AUTH_URL: "",
    BETTER_AUTH_SECRETS: "",
    BETTER_AUTH_TRUSTED_ORIGINS: "",
    HOST_BEHIND_TLS_PROXY: "",
  }
  const stubs = { ...base, ...unset, ...variables }
  for (const [name, value] of Object.entries(stubs)) vi.stubEnv(name, value)
  vi.resetModules()
  const { appOrigins, getSecrets } = await import("@/server/env.server")
  getSecrets()
  return appOrigins
}

const publicUrl = { BETTER_AUTH_URL: "https://app.example.com" }

test.each([
  [
    "development uses DEV_PORT and ignores BETTER_AUTH_URL",
    { NODE_ENV: "development", ...publicUrl },
    ["http://localhost:4100", "http://127.0.0.1:4100"],
  ],
  [
    "production uses PROD_PORT",
    { NODE_ENV: "production" },
    ["http://localhost:4101", "http://127.0.0.1:4101"],
  ],
  [
    "production uses a HOST that is another loopback address",
    { NODE_ENV: "production", HOST: "127.0.0.2" },
    ["http://127.0.0.2:4101"],
  ],
  [
    "production trusts only BETTER_AUTH_URL when it is set",
    { NODE_ENV: "production", ...publicUrl },
    ["https://app.example.com"],
  ],
  // Below: the form in which a browser sends the origin.
  [
    "port 80 is left out",
    { NODE_ENV: "production", PROD_PORT: "80" },
    ["http://localhost", "http://127.0.0.1"],
  ],
  [
    "port 443 stays with http",
    { NODE_ENV: "production", PROD_PORT: "443" },
    ["http://localhost:443", "http://127.0.0.1:443"],
  ],
  [
    "a HOST in capitals is the same host",
    { NODE_ENV: "production", HOST: "LOCALHOST" },
    ["http://localhost:4101", "http://127.0.0.1:4101"],
  ],
  [
    "IPv6 is shortened and in brackets",
    { NODE_ENV: "production", HOST: "0:0:0:0:0:0:0:1" },
    ["http://[::1]:4101"],
  ],
  [
    "BETTER_AUTH_URL loses capitals, port 443 and the final slash",
    {
      NODE_ENV: "production",
      BETTER_AUTH_URL: "https://App.Example.com:443/",
    },
    ["https://app.example.com"],
  ],
  [
    "BETTER_AUTH_URL with port 80 and IPv6",
    {
      NODE_ENV: "production",
      BETTER_AUTH_URL: "http://[0:0:0:0:0:0:0:1]:80",
    },
    ["http://[::1]"],
  ],
])("%s", async (_, variables, expected) => {
  expect(await originsFor(variables)).toEqual(expected)
})

test.each([
  ["the default", "127.0.0.1", "127.0.0.1"],
  ["another loopback address", "::1", "::1"],
  ["a public address, which stays with production", "0.0.0.0", "127.0.0.1"],
])("the dev server binds %s: %s", async (_, HOST, expected) => {
  const complete = { HOST_BEHIND_TLS_PROXY: "true", ...publicUrl }
  await originsFor({ HOST, ...complete })
  const { devHost } = await import("@/server/env.server")
  expect(devHost).toBe(expected)
})

test.each([
  "https://app.example.com/path",
  "https://app.example.com?query",
  "https://user@app.example.com",
  // Better Auth would trust every subdomain.
  "https://*.example.com",
])("BETTER_AUTH_URL must be an origin: %s", async (BETTER_AUTH_URL) => {
  await expect(originsFor({ BETTER_AUTH_URL })).rejects.toThrow(
    "BETTER_AUTH_URL"
  )
})

test.each([
  ["development", {}],
  ["production", {}],
  ["production", publicUrl],
])("Better Auth trusts appOrigins only: %s %o", async (NODE_ENV, variables) => {
  const origins = await originsFor({ NODE_ENV, ...variables })
  const { auth } = await import("@/server/auth.server")
  const { trustedOrigins } = await auth.$context
  expect(new Set(trustedOrigins)).toEqual(new Set(origins))
})

/** The message with which the environment is refused. */
async function refusal(variables: Record<string, string>): Promise<string> {
  const outcome = await originsFor(variables).catch((error: unknown) => error)
  if (!(outcome instanceof Error)) throw new Error("The values were accepted")
  return outcome.message
}

test.each([
  ["BETTER_AUTH_TRUSTED_ORIGINS", "https://marker.example"],
  ["BETTER_AUTH_SECRETS", `2:${"marker".repeat(8)}`],
])("%s is refused by name, without its value", async (name, value) => {
  const message = await refusal({ [name]: value })
  expect(message).toContain(`${name} is not supported`)
  expect(message).not.toContain("marker")
})

describe("a HOST that other machines can reach", () => {
  const acknowledged = { HOST_BEHIND_TLS_PROXY: "true" }

  test.each([
    "0.0.0.0",
    // Other spellings of 0.0.0.0 and ::
    "0",
    "0:0:0:0:0:0:0:0",
    "::",
    "192.0.2.10",
    "app.example.com",
    "127.0.0.1.example.com",
  ])("%s needs the acknowledgement and an https origin", async (HOST) => {
    const neither = await refusal({ HOST })
    expect(neither).toContain("HOST is not a loopback address")
    expect(neither).toContain("BETTER_AUTH_URL must be the public https://")

    expect(await refusal({ HOST, ...publicUrl })).toContain("HOST is not")
    expect(await refusal({ HOST, ...acknowledged })).toContain(
      "BETTER_AUTH_URL must be"
    )
    const http = { BETTER_AUTH_URL: "http://app.example.com" }
    expect(await refusal({ HOST, ...acknowledged, ...http })).toContain(
      "BETTER_AUTH_URL must be"
    )

    const complete = { HOST, ...acknowledged, ...publicUrl }
    expect(await originsFor({ NODE_ENV: "production", ...complete })).toEqual([
      "https://app.example.com",
    ])
  })

  test("only the word true acknowledges it", async () => {
    const variables = { HOST: "0.0.0.0", ...publicUrl }
    expect(
      await refusal({ ...variables, HOST_BEHIND_TLS_PROXY: "1" })
    ).toContain("HOST_BEHIND_TLS_PROXY")
  })
})

test.each(["127.0.0.1:80", "127.0.0.1/x", "user@127.0.0.1", "[::1]"])(
  "HOST must be an address: %s",
  async (HOST) => {
    expect(await refusal({ HOST })).toContain("HOST must be a host name")
  }
)

test("MCP_TOKEN must differ from BETTER_AUTH_SECRET", async () => {
  const same = "marker".repeat(8)
  const message = await refusal({ MCP_TOKEN: same, BETTER_AUTH_SECRET: same })
  expect(message).toContain("MCP_TOKEN must differ from BETTER_AUTH_SECRET")
  expect(message).not.toContain("marker")
})

test("without secrets the configuration loads, only getSecrets() fails", async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "")
  vi.stubEnv("MCP_TOKEN", "")
  vi.resetModules()
  const { getSecrets } = await import("@/server/env.server")
  expect(getSecrets).toThrow(
    /BETTER_AUTH_SECRET is missing\n\s*MCP_TOKEN is missing/
  )
})

test.each([
  ["missing", ""],
  ["the placeholder", "replace-me"],
  ["too short", "x".repeat(31)],
])("BETTER_AUTH_SECRET must not be %s", async (_, BETTER_AUTH_SECRET) => {
  await expect(originsFor({ BETTER_AUTH_SECRET })).rejects.toThrow(
    "BETTER_AUTH_SECRET"
  )
})

test.each([
  ["missing", ""],
  ["the placeholder", "replace-me"],
  ["too short", "x".repeat(31)],
  ["with a space", `${"x".repeat(32)} ${"y".repeat(32)}`],
  ["with a line break at the end", `${"x".repeat(32)}\n`],
])("MCP_TOKEN must not be %s", async (_, MCP_TOKEN) => {
  await expect(originsFor({ MCP_TOKEN })).rejects.toThrow("MCP_TOKEN")
})
