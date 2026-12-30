// The only place that reads the configuration from process.env. It does not load
// `.env` itself: the entry points do that through `scripts/load-env.ts`.
import { z } from "zod"

/**
 * The defaults of a local checkout, so that nothing has to be set for it.
 * `compose.yaml` and `.env.example` repeat them; tests/integration/defaults.test.ts
 * fails when they differ. The password belongs to the local container, which
 * listens on loopback only: a deployment sets its own.
 */
export const defaults = {
  DEV_PORT: 3410,
  PROD_PORT: 3411,
  HOST: "127.0.0.1",
  COMPOSE_PROJECT_NAME: "studio-journal",
  POSTGRES_PORT: 55441,
  POSTGRES_USER: "studio_journal",
  POSTGRES_PASSWORD: "local_dev_only",
  DATABASE_NAME: "studio_journal",
  TEST_DATABASE_NAME: "studio_journal_test",
}

const port = z.coerce
  .number("must be a port number")
  .int("must be a port number")
  .min(1, "must be a port number between 1 and 65535")
  .max(65535, "must be a port number between 1 and 65535")

const databaseName = z
  .string()
  .regex(
    /^[a-z_][a-z0-9_]{0,62}$/,
    "must be lower-case letters, digits and underscores (at most 63)"
  )

const publicOrigin = z
  .url({ protocol: /^https?$/, error: "must be an http(s) URL" })
  .transform((value) => new URL(value))
  .refine(
    ({ href, origin }) => href === `${origin}/`,
    "must be an origin only, without a path"
  )
  // Better Auth would read it as a pattern for trusted origins.
  .refine(({ hostname }) => !hostname.includes("*"), "must not have a wildcard")
  .transform(({ origin }) => origin)

const hostError = "must be a host name or an IP address, without a port"

// Brings the address into the form of a URL (lower case, short IPv6), which is
// also the one that is bound: what is checked below is what the server uses.
const bindAddress = z
  .string()
  .regex(/^[a-z0-9.:_-]+$/i, hostError)
  .transform((value, context) => {
    const url = `http://${value.includes(":") ? `[${value}]` : value}`
    if (URL.canParse(url)) return new URL(url).hostname.replace(/^\[|\]$/g, "")
    context.addIssue(hostError)
    return z.NEVER
  })

function isLoopback(host: string): boolean {
  return host === "localhost" || host === "::1" || /^127(\.\d+){3}$/.test(host)
}

// Better Auth reads these from process.env by itself and would let them change
// the trusted origins and the signing keys, past this file.
const unsupported = z
  .undefined("is not supported by this app, remove it")
  .optional()

// The minimum length also rejects placeholders such as `replace-me`.
const secret = z
  .string("is missing")
  .min(
    32,
    "must have at least 32 characters (generate one: openssl rand -base64 32)"
  )

const variables = z.object({
  // Set by the tools: Vite (development), Vitest (test), scripts/start.ts
  // (production). Not for `.env`.
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  DEV_PORT: port.default(defaults.DEV_PORT),
  PROD_PORT: port.default(defaults.PROD_PORT),
  HOST: bindAddress.default(defaults.HOST),
  HOST_BEHIND_TLS_PROXY: z
    .literal("true", 'must be "true" or unset')
    .optional(),

  POSTGRES_HOST: z.string().default("127.0.0.1"),
  POSTGRES_PORT: port.default(defaults.POSTGRES_PORT),
  POSTGRES_USER: z.string().default(defaults.POSTGRES_USER),
  POSTGRES_PASSWORD: z.string().default(defaults.POSTGRES_PASSWORD),
  DATABASE_NAME: databaseName.default(defaults.DATABASE_NAME),
  TEST_DATABASE_NAME: databaseName.default(defaults.TEST_DATABASE_NAME),
  // Used by Compose only.
  COMPOSE_PROJECT_NAME: z.string().default(defaults.COMPOSE_PROJECT_NAME),

  BETTER_AUTH_URL: publicOrigin.optional(),
  BETTER_AUTH_SECRETS: unsupported,
  BETTER_AUTH_TRUSTED_ORIGINS: unsupported,
})

const envSchema = variables.superRefine((values, context) => {
  const reject = (name: keyof typeof values, message: string) =>
    context.addIssue({ code: "custom", path: [name], message })

  // The server speaks plain HTTP: passwords, cookies and the MCP token would
  // cross the network readable.
  if (!isLoopback(values.HOST)) {
    if (!values.HOST_BEHIND_TLS_PROXY) {
      reject(
        "HOST",
        "is not a loopback address. The server has no TLS: use 127.0.0.1, or set HOST_BEHIND_TLS_PROXY=true if only a TLS proxy can reach it"
      )
    }
    if (!values.BETTER_AUTH_URL?.startsWith("https://")) {
      reject(
        "BETTER_AUTH_URL",
        "must be the public https:// origin when HOST is not a loopback address"
      )
    }
  }
})

export type Env = z.infer<typeof envSchema>

// No defaults and no fallback: they come from Infisical (scripts/with-secrets.ts).
const secretsSchema = z
  .object({
    BETTER_AUTH_SECRET: secret,
    // A Bearer token ends at the first space, so one with spaces never matches.
    MCP_TOKEN: secret.regex(/^\S+$/, "must not contain whitespace"),
  })
  .refine((values) => values.MCP_TOKEN !== values.BETTER_AUTH_SECRET, {
    path: ["MCP_TOKEN"],
    error: "must differ from BETTER_AUTH_SECRET",
  })

export type Secrets = z.infer<typeof secretsSchema>

function parse<T extends z.ZodType>(schema: T): z.infer<T> {
  // `NAME=` in `.env` counts as not set.
  const input = Object.fromEntries(
    Object.entries(process.env).filter(([, value]) => value !== "")
  )
  const result = schema.safeParse(input)
  if (result.success) return result.data

  // Names and reasons only, never the values.
  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join(".")} ${issue.message}`
  )
  throw new Error(
    `Invalid environment (see "Environment" in AGENTS.md):\n${problems.join("\n")}`
  )
}

export const env: Env = parse(envSchema)

/**
 * The address the dev server listens on: HOST, as in production. A HOST that
 * other machines can reach is for the built server behind a TLS proxy; the dev
 * server serves the sources and stays on loopback.
 */
export const devHost = isLoopback(env.HOST) ? env.HOST : defaults.HOST

/**
 * The secrets, apart from `env` because only the running server needs them: the
 * build, the migrations and the tools work without. `vite.config.ts` and
 * `scripts/start.ts` call this first, so a bad value stops the server at startup.
 */
export function getSecrets(): Secrets {
  return parse(secretsSchema)
}

/** Connection options for `pg`, without the database name. */
export const postgresServer = {
  host: env.POSTGRES_HOST,
  port: env.POSTGRES_PORT,
  user: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
}

/**
 * The origins under which browsers reach this server; the first one is the
 * base URL. Loopback has two names, so both are listed.
 */
function getAppOrigins(): [string, ...Array<string>] {
  const isProduction = env.NODE_ENV === "production"
  if (isProduction && env.BETTER_AUTH_URL) return [env.BETTER_AUTH_URL]

  const host = isProduction ? env.HOST : devHost

  // As a browser writes it in `Origin`: without port 80, IPv6 shortened.
  const originOf = (name: string) =>
    new URL(`http://${name}:${isProduction ? env.PROD_PORT : env.DEV_PORT}`)
      .origin
  // Without BETTER_AUTH_URL the server listens on a loopback address (see the
  // schema): one of the two names or another one such as ::1.
  if (["localhost", "127.0.0.1"].includes(host)) {
    return [originOf("localhost"), originOf("127.0.0.1")]
  }
  return [originOf(host.includes(":") ? `[${host}]` : host)]
}

export const appOrigins = getAppOrigins()
