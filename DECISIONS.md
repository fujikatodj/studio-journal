# Decisions

## shadcn preset

The preset is `b312zuXYZf`, applied with shadcn CLI 4.24.1 on 2026-12-30.
For feature work, use the existing components and tokens in `src/styles.css`.
The initial scaffold command uses the pinned CLI.

```bash
pnpm dlx shadcn@4.24.1 init --preset b312zuXYZf --template start --name app-template --no-monorepo
```

This is the form documented at https://ui.shadcn.com/docs/installation/tanstack
(`init --preset [CODE] --template start`); `--name` and `--no-monorepo` only
answer the prompts. shadcn CLI 4.24.1.

The preset settings come from `pnpm dlx shadcn@4.24.1 preset decode b312zuXYZf --json`.

```json
{
  "code": "b312zuXYZf",
  "version": "b",
  "values": {
    "menuColor": "inverted-translucent",
    "menuAccent": "subtle",
    "radius": "default",
    "font": "public-sans",
    "iconLibrary": "hugeicons",
    "theme": "mist",
    "baseColor": "mist",
    "style": "sera",
    "chartColor": "mist",
    "fontHeading": "outfit"
  },
  "derived": [],
  "url": "https://ui.shadcn.com/create?preset=b312zuXYZf"
}
```

The generated files use Base UI (`"style": "base-sera"` in `components.json`)
and `--radius: 0.625rem`.

## Pinned packages

All versions are exact. `package.json` pins them and the package manager.
Use pnpm's default store across checkouts.

### Dependencies

| Package | Version | Reason |
| --- | --- | --- |
| `@base-ui/react` | 1.10.0 | Primitives behind the preset's shadcn components |
| `@better-auth/drizzle-adapter` | 1.7.32 | Better Auth storage in Drizzle; same version as `better-auth` |
| `@fontsource-variable/outfit` | 6.0.0 | Heading font of the preset, self-hosted |
| `@fontsource-variable/public-sans` | 6.0.1 | Body font of the preset, self-hosted |
| `@gsap/react` | 2.1.2 | `useGSAP`: scoped animations that React reverts |
| `@hugeicons/core-free-icons` | 4.5.2 | Icon set of the preset |
| `@hugeicons/react` | 1.1.11 | React renderer for the icon set |
| `@modelcontextprotocol/server` | 2.6.0 | MCP server behind `/api/mcp` |
| `@tailwindcss/vite` | 4.3.5 | Tailwind 4 Vite plugin |
| `@tanstack/react-query` | 5.109.0 | Mutation state and cache for server function calls |
| `@tanstack/react-router` | 1.172.1 | Router used by TanStack Start |
| `@tanstack/react-router-ssr-query` | 1.167.4 | Query provider and SSR hand-over for the router |
| `@tanstack/react-start` | 1.170.3 | Application framework |
| `better-auth` | 1.7.32 | Authentication, users in the own database |
| `class-variance-authority` | 0.7.1 | Button variants |
| `cn` | 0.5.2 | Class merging helper from shadcn, used by the generated components |
| `drizzle-orm` | 1.0.0-rc.6 | Schema and queries; newest on the 1.0 line (`rc` tag), no stable 1.0 yet |
| `gsap` | 3.15.1 | Animation; GreenSock's own "no charge" license, not MIT |
| `nitro` | 3.0.26122300 | Node server for the production build |
| `pg` | 8.23.1 | PostgreSQL driver, used through `drizzle-orm/node-postgres` |
| `react` | 19.3.1 | UI library |
| `react-dom` | 19.3.1 | React DOM renderer |
| `shadcn` | 4.24.1 | CLI, and provides `shadcn/tailwind.css` imported by `src/styles.css` |
| `tailwindcss` | 4.3.5 | Styling |
| `tw-animate-css` | 1.5.0 | Animation utilities imported by the preset CSS |
| `zod` | 4.6.7 | Environment schema, server function input, MCP tool output |

### Dev dependencies

| Package | Version | Reason |
| --- | --- | --- |
| `@axe-core/playwright` | 4.14.1 | Accessibility checks in the E2E tests |
| `@modelcontextprotocol/client` | 2.6.0 | MCP client for the integration tests; same version as the server |
| `@playwright/test` | 1.66.1 | E2E test runner; its version fixes the Chromium build |
| `@tanstack/eslint-config` | 0.5.0 | Lint rules of the scaffold |
| `@tanstack/eslint-plugin-query` | 5.109.0 | Lint rules for Query; same version as `@tanstack/react-query` |
| `@tanstack/eslint-plugin-router` | 1.163.1 | Lint rules for Router |
| `@tanstack/intent` | 0.5.7 | Finds and loads the agent skills in the TanStack packages |
| `@tanstack/router-cli` | 1.168.4 | `generate-routes` script |
| `@types/node` | 24.19.5 | Node types, matching the Node 24 runtime |
| `@types/pg` | 8.23.1 | Types for `pg` |
| `@types/react` | 19.3.4 | React types |
| `@types/react-dom` | 19.3.0 | React DOM types |
| `@vitejs/plugin-react` | 6.4.0 | React support in Vite |
| `@vitest/browser-playwright` | 5.1.2 | Browser mode provider; same version as `vitest` |
| `auth` | 1.7.32 | Better Auth CLI, generates `src/server/auth-schema.ts` |
| `drizzle-kit` | 1.0.0-rc.6 | Generates and applies migrations; same version as `drizzle-orm` |
| `eslint` | 10.17.0 | Linter |
| `playwright` | 1.66.1 | Peer of the browser mode provider, and the install command |
| `prettier` | 3.10.3 | Formatter |
| `prettier-plugin-tailwindcss` | 0.8.1 | Sorts Tailwind classes |
| `typescript` | 6.0.3 | Type checker, held on 6.0.x |
| `vite` | 8.4.6 | Build tool and dev server |
| `vitest` | 5.1.2 | Test runner; TanStack Start requires 5.1.1 or later |
| `vitest-browser-react` | 2.3.0 | Renders React components in browser mode |

Requirements: Node >= 24.22.1, pnpm >= 12.11 (`engines`). Built with Node
24.22.3 and pnpm 12.27.0, which `packageManager` pins.

The Node minimum is also in
[`devEngines.runtime`](https://pnpm.io/package_json#devenginesruntime) with
`onFail: "error"`; change both together. This enforces the minimum for
`pnpm install`, `pnpm run` and `pnpm exec`. A direct `node` call bypasses the
check.

## Nitro

Nitro is the Node path documented by
[TanStack Start hosting](https://tanstack.com/start/latest/docs/framework/react/guide/hosting#nitro):
`nitro/vite` with the default `node-server` preset
(https://nitro.build/deploy/runtimes/node). Plugin order is
`tanstackStart()`, `nitro()`, `viteReact()`; `tailwindcss()` stays in front as
the scaffold placed it. `nitro@latest` uses date-based
version numbers (3.0.26122300).

## Ports

- `DEV_PORT` (default 3000) and `PROD_PORT` (default 3001), read through
  `scripts/ports.ts`. Precedence: shell environment, `.env`, default.
- Each Git worktree can override them in its own ignored `.env` or in the shell.
- Strict: Vite runs with `strictPort` and the Nitro server exits on `EADDRINUSE`,
  so neither moves to another port. That covers the same address only: on macOS a
  server still starts on loopback while another process holds the port on
  `0.0.0.0`. Vite then warns; Nitro has no check for it.
- The production variable is **not** called `PORT`: the Nitro Vite plugin lets
  `PORT` override `server.port`, so `pnpm dev` ended up on the production port.
  `vite.config.ts` also sets `PORT` to the dev port, so a `PORT` inherited from
  the shell cannot move the dev server.
- `pnpm start` runs `scripts/start.ts`, which passes `PROD_PORT` to Nitro as
  `NITRO_PORT`.
- Both servers listen on `HOST` (default `127.0.0.1`). `scripts/start.ts` passes
  it to Nitro as `NITRO_HOST`, because Nitro itself listens on all interfaces
  when nothing is set; `vite.config.ts` sets `server.host`. Vite's own default,
  `localhost`, bound only one of the two loopback addresses, so a request to
  `127.0.0.1` could fail. With a `HOST` that is not loopback the dev server stays
  on `127.0.0.1`: that setting is for the built server behind a TLS proxy, and
  the dev server serves the sources.
- Vite allows one dev process per checkout. A second one in the same folder
  needs `--bypass-lock`; separate worktrees are not affected.

## Environment

- `src/server/env.server.ts` holds the Zod schemas and is the only place that reads
  the configuration from `process.env`. `env` is parsed on first import. Errors
  name the variable and the reason, never the value.
- Every variable that is not a secret has a default there, so a single checkout
  needs no `.env`. `compose.yaml` cannot import them and repeats four;
  `tests/integration/defaults.test.ts` fails when it or `.env.example` differs.
- **The default of `POSTGRES_PASSWORD` is for the local container only**, which
  listens on loopback. It is public in this repository. A deployment must set
  `POSTGRES_HOST`, `POSTGRES_USER` and `POSTGRES_PASSWORD` itself; nothing stops it
  when it forgets to. See also "Before exposing this to a network".
- `scripts/load-env.ts` is the only place that loads `.env`; variables from the
  shell win. Each entry point (Vite, Vitest and Drizzle config, `start.ts`,
  `db-setup.ts`) imports it first. The server code does not load files.
- `scripts/ports.ts` has no parsing or defaults of its own any more; it only
  passes on values of the env module.
- `NODE_ENV` is in the schema but not in `.env.example`: Vite, Vitest and
  `scripts/start.ts` set it.
- The scripts around the Infisical CLI read `INFISICAL_ENV` and look whether the
  two secrets are set. They run before the env module.
- `BETTER_AUTH_TRUSTED_ORIGINS` and `BETTER_AUTH_SECRETS` are refused when they are
  not empty: Better Auth reads both from `process.env` by itself, so they would
  change the trusted origins and the signing keys past the schema. To support one,
  give it a schema and pass it to `betterAuth()` explicitly.
- `MCP_TOKEN` must differ from `BETTER_AUTH_SECRET` and contain no whitespace.
- An invalid value stops every command that loads the env module, including
  `pnpm build`. A missing secret stops `pnpm dev` and `pnpm start` at startup.

### Secrets

Owner decision of 2026-12-30: secrets come from Infisical (project `app-template`,
environment `dev`), not from a hand-written `.env`. Checked against
`infisical --help` and the source of
[CLI 0.43.138](https://github.com/Infisical/cli/tree/v0.43.138).

- `BETTER_AUTH_SECRET` and `MCP_TOKEN` have no default and no fallback. They are
  apart from `env`, in `getSecrets()`, because they are runtime configuration: the
  build, the migrations and the tests of a fresh clone work without.
- `scripts/with-secrets.ts` starts `dev`, `start` and `auth:generate`: directly if
  both are set, otherwise through `infisical run`. If only one is set, Infisical's
  value wins, and other secrets of the environment are injected as well.
- `--env` is always passed (`INFISICAL_ENV`, default `dev`), so `defaultEnvironment`
  in `.infisical.json` has no effect. `--log-level=error` is fixed because the CLI
  also obeys `LOG_LEVEL` and logs all injected values at `debug`.
- The Infisical CLI is a prerequisite installed on the machine, not a package of
  the stack. The scripts only need it when the secrets are not set.
- `infisical run` keeps an encrypted copy of the last secrets in `~/.infisical` and
  uses it when it is offline.
- Tests and `pnpm verify` get throwaway values from
  `scripts/throwaway-secrets.ts`. Values that are set are used instead.

`pnpm secrets:init` creates missing secrets. What remains exposed:

- A new value exists in the memory of the script, of `cat` and of the CLI, and in
  the pipes between them. It is not in arguments, shell history, files or output.
  A process of the same user that can read their memory could read it.
- To find existing names, `infisical run` hands all secrets of the environment to a
  short child process that prints names only. The CLI has no command that lists
  names without values.
- Check and creation are two steps, and `infisical secrets set` overwrites. A secret
  created by someone else in between would be replaced; do not run it twice at once.

### Network bind

The Node server has no TLS. A `HOST` other than `localhost`, `127.x.x.x` or `::1`
is therefore refused unless both are set:

- `HOST_BEHIND_TLS_PROXY=true`: the operator confirms that only a TLS proxy can
  reach the port. The app cannot check this.
- `BETTER_AUTH_URL` with the public `https://` origin. It also turns `Secure`
  cookies on.

A deployment behind a TLS proxy:

- Proxy on the same machine: keep `HOST=127.0.0.1` and set only `BETTER_AUTH_URL`.
- Proxy elsewhere, for example in another container: set `HOST` and both, and let a
  firewall or a private network admit nothing but the proxy.
- The proxy must pass the original `Host` (the MCP guard compares it) and remove
  `X-Forwarded-*` headers sent by clients.
- Read "Before exposing this to a network" first.

The rule is part of the schema of `env`, so it also stops `pnpm dev` and `pnpm build`.
`HOST` is brought into the form of a URL first (`0` is `0.0.0.0`), and that form is
what `pnpm start` binds. Only `pnpm start` is covered: the built
`.output/server/index.mjs` started directly reads `NITRO_HOST` by itself.

## Database

- `postgres:18-alpine`. The volume is mounted at `/var/lib/postgresql`, not
  `.../data`: from 18 on, `PGDATA` is `/var/lib/postgresql/18/docker`
  ([Docker Hub, section PGDATA](https://hub.docker.com/_/postgres)). Published
  on `127.0.0.1` only, default port 55440 (free next to the other projects here).
- One container serves all worktrees. The compose project name is fixed
  (`app-template`, overridable with `COMPOSE_PROJECT_NAME`), so `docker compose
  up` in a second worktree reuses the container. `COMPOSE_PROJECT_NAME` and
  `POSTGRES_*` must be the same in every worktree: a different port or password
  would make compose recreate the shared container. Data survives in the volume,
  but `POSTGRES_USER` and `POSTGRES_PASSWORD` only take effect on an empty one.
- Each worktree has its own `DATABASE_NAME` and `TEST_DATABASE_NAME`.
  `pnpm db:setup` creates both if missing, `pnpm db:migrate` migrates the
  development database, and `pnpm test` creates and migrates the test database.
- Vitest points `DATABASE_NAME` at the test database for its workers, so the
  tests use the unchanged `db.server.ts` and never touch development data.
- Drizzle 1.0 rc now recommends its own driver (`drizzle-orm/postgres`). The
  template stays on `pg`, as planned; `drizzle-orm/node-postgres` is supported.

### Better Auth adapter

- Drizzle 1.0 uses `@better-auth/drizzle-adapter/relations-v2` and passes
  `authRelations` to `drizzle()`, as described in the
  [adapter docs](https://better-auth.com/docs/adapters/drizzle#drizzle-relations-v2).
- `pnpm auth:generate` rewrites `src/server/auth-schema.ts`; do not edit that
  file by hand. Run `pnpm db:generate` and `pnpm db:migrate` after it.
- The CLI imports the existing schema through `auth.server.ts`; keep the
  generated file in the checkout.
- `tests/integration/auth.test.ts` covers sign-up, password storage through the
  database adapter, sign-in, session lookup and a rejected password.

## Auth

Server side only: there is no sign-in page. Checked on 2026-12-30 against the
Better Auth docs
([TanStack Start](https://better-auth.com/docs/integrations/tanstack),
[options](https://better-auth.com/docs/reference/options),
[security](https://better-auth.com/docs/reference/security)) and the TanStack
Start docs
([middleware](https://tanstack.com/start/latest/docs/framework/react/guide/middleware),
[server primitives](https://tanstack.com/start/latest/docs/framework/react/guide/authentication-server-primitives)).

- `src/routes/api/auth/$.ts` passes `/api/auth/*` to Better Auth.
- `appOrigins` in `env.server.ts` gives the base URL and the trusted origins.
  `localhost` and `127.0.0.1` on `DEV_PORT` or `PROD_PORT`, or the one address
  the server listens on when that is another loopback address.
- `BETTER_AUTH_URL` can replace them in production. It is needed
  behind a proxy, over HTTPS and with a `HOST` that is not loopback; otherwise
  requests from the public origin get 403. It must not contain a wildcard, which
  Better Auth would read as a pattern.
- All origins go through `URL.origin`, the form browsers send: no port 80 or 443
  where it is the default, lower case, short IPv6. The comparisons are exact.
- `scripts/start.ts` sets `NODE_ENV=production`. The build does not set it at run
  time, and both the port of the origins and Better Auth depend on it. Starting
  `.output/server/index.mjs` directly needs the same variable.

### Guard for server functions

- `src/lib/auth-middleware.ts`: `authMiddleware` lets only signed-in calls through,
  `sessionMiddleware` lets every call through. Both put `{ user, session }` in
  `context.session`; with `sessionMiddleware` it can be null.
- Attach one of them to every server function that touches private data. A
  `beforeLoad` check in a route does not protect the function.
- The file has no `.server` suffix because `*.functions.ts` files import it and
  client code imports those. The compiler removes the `.server()` bodies and their
  imports from the client bundle; a direct client import of a `*.server.ts` file
  still fails the build.
- A rejected call has status 401 and throws `UnauthenticatedError`. Start sends
  only the message of an error to the client, so check it with
  `isUnauthenticatedError()` from `src/lib/auth-error.ts`, not with `instanceof`.
- Do not return `context.session` to the client as a whole: it contains the
  session token. Return the fields the page needs.
- There is no `src/start.ts`, so Start adds its CSRF check for server functions by
  itself. Whoever adds that file must add `createCsrfMiddleware()` to it.

### Failures and logs

- `src/server/log.server.ts` is the only place that logs a failure: a stable event
  name plus the class and code of the error (`42P01`, `ECONNREFUSED`), never the
  message or the exception. A Drizzle message contains the SQL, `detail` of a
  PostgreSQL error can quote values, and with Drizzle's `paramsInErrors` (off by
  default in 1.0.0-rc.6) the message lists all bound values, such as a session
  token.
- Better Auth gets it as its
  [`logger`](https://better-auth.com/docs/reference/options#logger). Known messages
  become events such as `auth.origin_rejected`; the rest is
  `auth.unclassified`, because its messages can contain values. To see one while
  debugging, set a breakpoint there. Add an event when a new plugin brings its own.
- The logger alone is not enough: for an unexpected exception the router of Better
  Auth calls `console.error` itself. `onAPIError.throw` hands it to the auth route
  instead, which logs `auth.request_failed` and answers 500 without a body.
- Start sends the message of a thrown error to the client. Server functions wrap
  database work in `withInfrastructure()`: status 500 and the message
  `INTERNAL_ERROR`. `sessionMiddleware` does the same for the session lookup; the
  401 of `authMiddleware` is not touched. New server functions must do the same.

### Security defaults

| Setting | Value | Source |
| --- | --- | --- |
| Origin and CSRF checks | On, set explicitly: Better Auth turns the origin check off under `NODE_ENV=test` when it is not set | [Security](https://better-auth.com/docs/reference/security#csrf-protection) |
| Cookie attributes | Default: `HttpOnly`, `SameSite=Lax`, `Path=/`, no `Domain` | [Cookies](https://better-auth.com/docs/concepts/cookies) |
| `Secure` cookies | Default: follows the base URL, so on (with the `__Secure-` prefix) for an `https` `BETTER_AUTH_URL` and off for local `http` | [Security](https://better-auth.com/docs/reference/security#cookies) |
| Session lifetime | Default: 7 days, extended when used after 1 day | [Sessions](https://better-auth.com/docs/concepts/session-management#session-expiration) |
| Session cookie cache | Default: off, so a revoked session ends at once | [Sessions](https://better-auth.com/docs/concepts/session-management#cookie-cache) |
| Rate limit | Set to on everywhere (default: production only); default limits: 100 requests in 10 s, sign-in and sign-up 3 in 10 s | [Rate limit](https://better-auth.com/docs/concepts/rate-limit) |
| Rate limit storage | Default: memory, so per process and empty after a restart | [Rate limit](https://better-auth.com/docs/concepts/rate-limit#storage) |
| Client address | Changed: the route sets `x-client-ip` from the connection. The default header `X-Forwarded-For` can be set by any client and would let it escape the limit | [Rate limit](https://better-auth.com/docs/concepts/rate-limit#clients-connect-directly) |
| Password length | Default: 8 to 128 characters | [Options](https://better-auth.com/docs/reference/options#emailandpassword) |
| Password hashing | Default: `scrypt` | [Security](https://better-auth.com/docs/reference/security#password-hashing) |
| Email verification | Default: off; the template sends no email | [Email and password](https://better-auth.com/docs/authentication/email-password) |
| Sign-in after sign-up | Default: on. Sign-up therefore answers 422 for a known address, which reveals that it is registered | [Email and password](https://better-auth.com/docs/authentication/email-password#email-enumeration-protection) |
| Telemetry | Default: off | [Options](https://better-auth.com/docs/reference/options#telemetry) |

What the origin check covers: a foreign `Origin` gets 403 on every `POST` that
carries a cookie, and on sign-in and sign-up also without one. A request without
cookies, `Origin`, `Referer` and Fetch Metadata (not a browser) is accepted.
Direct `auth.api` calls skip the check and the rate limit.

### For a later sign-in page or deployment

- Use the Better Auth client against `/api/auth/*`, not a server function around
  `auth.api.signInEmail`: that would skip the origin check and the rate limit.
- Handle 401 (wrong email or password), 422 (address taken) and 429
  (`X-Retry-After` in seconds).
- Anyone who reaches the server can sign up. Set
  `emailAndPassword.disableSignUp` if that is not wanted.
- There is no password reset; it needs `sendResetPassword` and an email service.
- Behind a proxy every client has the proxy's address and shares one rate limit.
  Then let the proxy set a header and name it in `ipAddressHeaders`.
- `localhost` and `127.0.0.1` are both trusted but have separate cookies.

### Tests

- `failures.test.ts` runs against the maintenance database `postgres`, which has no
  tables: every query of the app really fails, and nothing can be written.
- The tests call the Start request handler in the test process: real routing,
  route handler, middleware and Better Auth, without a port or a build. They do
  not cover the Node server adapter, whose request object differs (it cannot be
  copied with `new Request(request)`), so check auth changes with `pnpm start` too.
- `vitest.config.ts` loads `tanstackStart()`, as the
  [testing guide](https://tanstack.com/start/latest/docs/framework/react/guide/testing)
  describes, and turns `fsModuleCache` off: with it, server functions fail from the
  second run on with "Invalid server function ID".

## Import protection

`tanstackStart({ importProtection: { behavior: "error" } })`, so a client import
of `*.server.*` fails in dev and build. Checked against
[the import protection guide](https://tanstack.com/start/latest/docs/framework/react/guide/import-protection).

## Scaffold conventions

- Keep peer conflicts visible. The project omits `legacy-peer-deps` and pins
  TypeScript to 6.0.x because typescript-eslint excludes TypeScript 7.
- TanStack devtools are omitted because their event bus uses a fixed port.
  `pnpm start` serves the production build.
- ESLint ignores `.output`. Prettier ignores the generated `routeTree.gen.ts`.

## Stack check page

The one page, `/`, proves the stack with one button. Checked on 2026-12-30
against the TanStack docs
([server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions),
[Query integration](https://tanstack.com/router/latest/docs/integrations/query)).

### TanStack Query

- `getRouter()` creates the `QueryClient`, so the server has one per request.
  `setupRouterSsrQueryIntegration` adds the provider; there is none in the tree.

### Server function

- `runStackCheck` uses `.validator()`, the current name of the input check. It
  takes no input, and `z.strictObject({})` rejects anything a caller adds.
- Insert and count run in one transaction behind `pg_advisory_xact_lock`.
  Without the lock, parallel calls report the same total. The calls therefore
  run one after another, and `count(*)` grows with the table: fine for a
  template check, not for a busy counter.
- "Database time" is the `created_at` of the inserted row (`now()`).
- Anonymous calls write a row and there is no rate limit on server functions.
  Remove the page or limit it before a deployment that strangers reach.

### Page and animation

- `src/lib/gsap.ts` is the only place that imports GSAP and registers plugins.
- The result is rendered visible; `gsap.from()` sets the start state (opacity
  and transform only) inside `gsap.matchMedia()` for
  `prefers-reduced-motion: no-preference`. A missing bundle must leave the
  content visible. GSAP's `autoAlpha` toggles visibility and can hide content
  from assistive technology.
- The animation starts from the data, in `useGSAP` with `scope` and
  `dependencies`, not from the click handler: the result does not exist yet when
  the handler runs. So `contextSafe` is not used; anything that animates directly
  from an event handler needs it.
- The button keeps focus while pending (`focusableWhenDisabled` of Base UI). It
  is marked with `aria-disabled` and `data-disabled` instead of `disabled`, so
  the dimming is added as `aria-disabled:opacity-80`.
- `<html data-hydrated="true">` is set after hydration, for browser tests.

### Stack check design

- Anchor one `max-w-lg` surface at 25svh. It grows down from the action,
  keeping the 44px preset button stationary without an empty result box.
- Outfit at 3xl identifies the tool. Public Sans at base explains the write,
  and sm tabular figures align the result rows. Long names wrap.
- Use the system colour scheme for the existing palettes and Tailwind dark
  variant so they work before hydration.
- Idle is silent. Pending uses a static hourglass and text. One atomic status
  reports success with values or a retry message. The same button retries.
- Only a successful result enters, rising 4px while fading in over 240ms
  with `power2.out`. Reduced motion shows it immediately. Suppress the button
  transition and press shift. Omit loops, secondary controls and extra UI kits.

### Stack check reflow

- Query the available width inside the main padding in rem. Below Tailwind's
  3xs container size (16rem), reduce card and button padding. This responds to
  larger root text even when the viewport stays fixed. At 320px with default
  text the container still has 18rem, so the original layout stays intact.
- Stack each value below its label with a small gap and align both left. The
  timestamp wraps at the space between date and time. Allow an emergency
  break for an unusually long token. Keep the existing session fallback.
- Let the label wrap at spaces and the button grow from its preset h-11
  minimum. The icon stays beside the label in all states.
- Check both 320px and 375px at 200% root text size in light mode before and
  after success.
  Check the button contents separately because they can spill into the card
  without widening the document.

### Stack check availability

- Render the native disabled button at the preset 50% opacity until the route's
  `useHydrated()` returns true. Tab skips it and the browser prevents activation.
  Never queue an early press for a later database write. Only a pending request
  uses the focusable disabled state, so keyboard users keep their place.
- Render one JavaScript hint below the card in HTML. With scripting off it is
  visible immediately. Otherwise delay the opacity switch by 1.5 seconds with
  CSS and zero duration. Hydration removes the hint before a typical first load
  can show it. A blocked or slow bundle needs no script to reveal it. The copy
  states the requirement without guessing why the button is unavailable.
- The hint sits outside the card so its removal moves neither card nor button.

### Tests

- Tests that write to `stack_checks` stay in `stack-checks.test.ts`: test files
  run in parallel, and the exact totals depend on there being one writer. The
  tests of the MCP tool are there for the same reason.

## MCP endpoint

`/api/mcp` serves one read-only tool, `stack_status`: the database time and the
number of rows in `stack_checks`. Checked on 2026-12-30 against the
[TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) 2.6.0
(`docs/serving/http.md`, `docs/serving/web-standard.md`, `docs/testing.md`) and
the MCP specification 2026-07-28.

- `src/server/mcp.server.ts` registers the tools; new ones go there.
  `createMcpHandler` builds a server per request, so the endpoint is stateless.
  The database pool stays in `db.server.ts`.
- Clients of the 2025 protocol revisions are served too, the SDK's default.
- The SDK sends the message of a thrown error to the client. Drizzle's contains
  the SQL, so the tool logs an event and throws an error without details. New tools
  must do the same.

### Protection

- The SDK checks neither token nor `Host` nor `Origin`.
  `src/server/mcp-guard.server.ts` does, before the SDK sees the request. The
  route uses `ANY`, so this holds for every method.
- Basis: the specification, Streamable HTTP, section
  ["Security & Endpoint"](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http):
  validate `Origin` and answer 403 when it is present and invalid, bind to
  localhost, authenticate every connection. The `Host` check is the SDK's advice
  against DNS rebinding.
- `Host` and `Origin` must match `appOrigins` exactly, including the port. The
  SDK's own helpers ignore the port and would accept every other app on
  localhost. A request without `Origin` passes, one without `Host` does not.
- Behind a proxy, set `BETTER_AUTH_URL` and let the proxy pass the original
  `Host`; `X-Forwarded-Host` is ignored because any client can set it.
- `MCP_TOKEN` is required, with at least 32 characters. Its SHA-256 digest is
  compared with `timingSafeEqual`. The SDK's `requireBearerAuth` is not used: it
  is made for OAuth tokens and rejects a token without an expiry time.
- Status codes: 403 for `Host` or `Origin`, then 401 with
  `WWW-Authenticate: Bearer`. There are no CORS headers.
- The token is one shared secret without user, scope or expiry; to revoke it,
  change it and restart. Failed attempts are not rate limited.

## Before exposing this to a network

Accepted for local use after the security review of 2026-12-30. Each point must
change before a deployment that others can reach:

- **Sign-up is open** and answers 422 for a known address, which reveals who is
  registered; addresses are not verified. Disable sign-up or require invitations;
  for public sign-up require verification and answer the same in both cases.
- **Passwords** need only 8 characters. Raise `minPasswordLength` where the
  password is the only factor.
- **Rate limits** are kept per process: empty after a restart and multiplied by
  replicas. Behind a proxy all clients share one bucket. Use a shared store, and
  take the client address from a header that only the proxy can set.
- **The MCP token** is one shared secret without user, scope or expiry, and failed
  attempts are not limited. Give each client its own expiring, scoped token and
  limit attempts, request size and concurrency at the proxy.
- **The database user** is the superuser of the local container. Give the app a
  role that owns nothing and has only the rights it needs, keep migrations on
  another one, and use TLS to a remote database.
- **The anonymous stack check** writes a row per call, waits for a lock and has no
  rate limit and no statement timeout. Remove or restrict it, and set
  `statement_timeout` and `lock_timeout`.

## Tests and `pnpm verify`

References for the test and lint setup cover
[browser mode](https://vitest.dev/guide/browser/),
[component testing](https://vitest.dev/guide/browser/component-testing),
[Query lint](https://tanstack.com/query/latest/docs/eslint/eslint-plugin-query),
[Router lint](https://tanstack.com/router/latest/docs/eslint/eslint-plugin-router).

### Vitest projects

- `server` (Node) holds the integration tests, `client` runs `tests/client/` in
  Chromium. Components are rendered with `vitest-browser-react`, which the Vitest
  docs name for React, instead of `@testing-library/react`.
- The client tests replace only `stack-check.functions`; router, Query and Base
  UI are real. The project needs the Start plugin, because `useServerFn` does not
  resolve without it.
- No port is set for browser mode; Vitest takes the next free one.

### E2E

- Chromium only, against the production build and `pnpm start` on `PROD_PORT`.
  `reuseExistingServer` is off, so a taken port is an error. Rebuilding while
  the preview runs can invalidate the files its browser tests use.
- The server under test gets the test database as `DATABASE_NAME`, no
  `BETTER_AUTH_URL` and always `HOST=127.0.0.1`. The global setup is the one of the integration tests.
- `blocked-bundle.spec.ts` blocks all script files with JavaScript on. It differs
  from the test without JavaScript: `scripting: enabled` styles apply.
- The signed-in test creates a user with a random address and deletes it. Rows in
  `stack_checks` stay, so the tests assert that the count rises, not exact totals.
- **Coverage gap:** axe runs only with `prefers-reduced-motion: reduce`, so it
  never sees the page mid-animation, for example the contrast of a half faded-in
  result.

### Timeouts

- Import large packages while the test file is collected so the first import
  does not consume a timed test's budget.

### `verify`

- `scripts/verify.mjs` starts lint, format, both Vitest projects and the build at
  once. `typecheck` follows the build, which generates the route types, and runs
  even if the build failed.
- E2E follows the build and is reported as `skipped` (a failure) if the build
  failed, because it would test an old build. It also waits for `test:server`:
  both write to the test database, and the server tests expect exact totals.
- The script loads no environment and holds no values: each tool reads it through
  `env.server.ts`. The Vitest and the Playwright config generate the secrets.
- `pnpm test:e2e` builds first; `verify` uses `test:e2e:built` after its own build.

### Spec gate

Rules, commands and limits: [docs/production-rules.md](docs/production-rules.md).

- `scripts/spec-check.mjs` checks only folders in `specs/` with a `GATE.md`. The
  file is the one switch, per feature: every form of spec and every branch name is
  fine without it.
- A `GATE.md` on `main` counts for every branch. Otherwise a branch could switch the
  check off by deleting it.
- `scripts/spec-check.mjs` and the module it imports use Node built-ins only. The
  mandatory sections come from `specs/_template/`, so template and check cannot
  drift apart.
- On `feature/<NNN-slug>` the approval counts as it is on `main`, and the specs on
  the branch must be the same. Otherwise a feature could approve itself or change
  a spec along with the code.
- No Git hooks: `pnpm verify` is the one place where checks run.

### ESLint

- `@tanstack/eslint-config` 0.5.0 includes neither TanStack plugin. Added:
  `flat/recommended` of the Query plugin and `flat/react-recommended` of the
  Router plugin.
- `pnpm lint` runs with `--max-warnings 0`: the Router rules are warnings and
  would otherwise never fail a run.
- Prettier now also covers `*.mjs`.

## Agent tooling

Checked on 2026-12-30. Sources, commits and rejected offers:
[docs/tooling.md](docs/tooling.md).

- Only offers of the stack's own maintainers, configured in the repository. Where
  they have no installer that stays inside the project, their skill folders are
  copied unchanged at a recorded commit.
- TanStack skills come through Intent, not `pnpm approve`: pnpm sees only direct
  dependencies and would miss the `router-core` and `start-client-core` skills
  that the entry skills refer to.
- `skills.dirs` is set in `pnpm-workspace.yaml`. Without it, `pnpm approve` saves
  the directories in the global pnpm config.
- The Better Auth skills are copied although their repository has no license
  (owner decision of 2026-12-30; details in `docs/tooling.md`).
- The Design Agent runs only on `gpt-6.3-astra` (owner decision of 2026-12-30), so
  it has a definition file only for Codex. The other roles have one per client.
  Models, escalation and write scopes are in the
  [team table](docs/orchestrator.md#team); only the owner changes them.
- `src/styles.css` limits the class scan to `src/` with
  [`source("./")`](https://tailwindcss.com/docs/detecting-classes-in-source-files).
  This keeps examples in copied skills, Markdown and tests out of production
  CSS. Classes outside `src/` need an `@source` line.

## Normal mode and production rules

Owner decision of 2026-12-30: normal mode is the default, the strict flow applies
only when the owner asks for it. No incident had ever harmed a project, and the
strict flow had not carried a single feature, so guards must earn their place.

- An agent decides whether a definition is missing, by the text in `AGENTS.md`. A
  script can only see empty sections, not whether something is needed.
- A copy may keep growing. It is rebuilt only under production rules.
- `PRODUCT.md` and `DESIGN.md` help the agents and are not checked. There is no
  `TECH.md`: this file has that job, and values stay in `src/styles.css`.
- One `pnpm verify` serves both. It takes about 15 s, so a lighter second command
  would save nothing worth maintaining.
- `test:client` passes without test files (`--passWithNoTests`), because a copy
  deletes the tests of the page it replaces. So a lost client test is not noticed
  in the template either.
- What stays strict everywhere protects data: secrets, isolation, error output,
  containers and worktrees.

## Independent copies and feature worktrees

Owner decision of 2026-12-30.

- A copy shares nothing with the template ([README](README.md#independent-copy)):
  otherwise its migrations, tests or secrets commands could reach the template's
  data. The copy changes the defaults, not only `.env`, so that its clones and
  worktrees stay apart too. The port mutation in `defaults.test.ts` is derived from
  the defaults and therefore holds for any port.
- `pnpm isolation:check` compares the host and port the database scripts use with
  what the copy's Compose file publishes. `POSTGRES_HOST` from a shell or `.env`
  would otherwise send them to another server while every name looks right. It also
  refuses the template's project, volume and port; these are fixed in the script and
  spelled so that renaming the copy by search-and-replace does not change them.
- The orchestrator creates feature worktrees and removes them only after
  integration, under production rules at step 10, after review, rework and recorded
  evidence. A worktree removed by
  the implementation agent would take the rework base and `.verify-log.jsonl`
  with it.
- Browsers are installed with `PLAYWRIGHT_SKIP_BROWSER_GC=1`: the browser cache is
  shared by all projects of the user.

## Documentation baseline

The template's startup guides and current decisions carry forward operational
lessons. Git history retains the earlier benchmark, acceptance and dry-run
records. The existing `LEARNINGS.md` and `docs/model-routing-review.md` remain
the entry points for future lessons and routing results.
