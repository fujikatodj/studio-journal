# app-template

TanStack Start, React 19, Vite 8, Tailwind 4 and shadcn/ui (Base UI), served in
production by Nitro on Node.

## Node

Node 24.22.1 or later (`devEngines` in `package.json`): `pnpm install`, `run` and
`exec` refuse an older one. If `node -v` shows an older version, `which -a node`
lists what else is installed; put a new enough one first on `PATH`, with your
version manager or for one command:

```bash
PATH="/path/to/node-24/bin:$PATH" pnpm verify
```

Only pnpm checks this. A direct `node scripts/…` call runs on whatever is first.

## Setup

```bash
pnpm install
docker compose up -d --wait # PostgreSQL, shared by all worktrees
pnpm db:setup               # create the databases of this worktree
pnpm db:migrate
PLAYWRIGHT_SKIP_BROWSER_GC=1 pnpm exec playwright install chromium  # once, for the browser tests
pnpm verify                 # every check
```

pnpm reports two TanStack packages as awaiting approval on install. That is
intended: see "pnpm approve" in [docs/tooling.md](docs/tooling.md#notes-on-use).

This needs no `.env`, no Infisical and no exported variables. Only the running
app needs secrets:

```bash
pnpm dev                    # DEV_PORT
pnpm build && pnpm start    # PROD_PORT
```

Both listen on `HOST` (default `127.0.0.1`), so `127.0.0.1` and `localhost` work.

## Independent copy

Everything is built in a copy, never in the template. A copy shares nothing with
it: no Git history, container, volume, ports, databases or Infisical project. It
can be thrown away or keep growing into a project.

1. Copy the tracked files only, so no `.env` comes along, and start a new history:

   ```bash
   mkdir <folder>                       # must not exist yet
   git -C <template> archive main | tar -x -C <folder>
   cd <folder>
   rm .infisical.json                   # it names the template's Infisical project
   git init -b main
   ```

2. Give the copy its own names and free ports
   (`lsof -nP -iTCP:<port> -sTCP:LISTEN` prints nothing for a free one). Change
   the defaults, so that every clone and worktree of the copy has them without
   `.env`:

   | What | Where |
   | --- | --- |
   | `COMPOSE_PROJECT_NAME`, `POSTGRES_PORT`, `DEV_PORT`, `PROD_PORT`, `DATABASE_NAME`, `TEST_DATABASE_NAME` | `defaults` in `src/server/env.server.ts`, and the same in `.env.example` |
   | Compose project name and PostgreSQL port | `compose.yaml` |
   | Project name | `name` in `package.json`, the title in `src/routes/__root.tsx`, the server name in `src/server/mcp.server.ts` |

   Database names take lower-case letters, digits and underscores, and the two
   differ. `tests/integration/defaults.test.ts` fails when the three files of
   defaults disagree.

3. Install, and format: a longer name can break a line differently.

   ```bash
   pnpm install
   pnpm format
   ```

4. Check the isolation, before any database or secrets command. Shell variables
   and `.env` win over the defaults, so this shows the values that count:

   ```bash
   pnpm isolation:check
   docker volume ls -q --filter name=<compose project>_pgdata   # nothing: new storage
   ```

   The check fails unless the database scripts connect to `127.0.0.1` on the port
   this copy's Compose file publishes, and as long as the Compose project, the
   volume or that port is the template's. It does not know other projects or the
   values you chose: go on only if it passed and every value it shows is the copy's
   own. It covers only the shipped `compose.yaml`: with a custom override or changed
   volume mounts it can miss the template's volume or a second published port. It
   prints the resolved Compose names, so never use a secret as a project or volume
   name.

### Build in the copy

After steps 1 to 4, in [normal mode](AGENTS.md#modes):

5. Say what you want, in any form. What is known about the product and the design
   goes into `PRODUCT.md` and `DESIGN.md`; the agent drafts what is missing.

6. Build the pages. If they replace the start page, delete its tests **before** the
   first `pnpm verify`: each of them would wait for a button that is gone, which
   costs minutes of timeouts.

   ```bash
   rm tests/client/stack-check-button.test.tsx tests/e2e/*.spec.ts
   ```

   Then write one browser test, `tests/e2e/<name>.spec.ts`: the page loads, the
   main flow works, no console errors. Keep `tests/integration/`.

7. Run the first check and commit. The inherited tests need PostgreSQL and create
   their test database themselves.

   ```bash
   docker compose up -d --wait
   pnpm verify
   git add -A && git commit -m "feat: add the first pages"
   ```

8. Show it on `DEV_PORT`, with secrets that live as long as the command, and take
   screenshots from a second terminal:

   ```bash
   BETTER_AUTH_SECRET="$(openssl rand -base64 32)" MCP_TOKEN="$(openssl rand -hex 32)" pnpm dev
   pnpm exec playwright screenshot --full-page --viewport-size=375,812 <url> screenshots/mobile.png
   pnpm exec playwright screenshot --full-page --viewport-size=1280,800 <url> screenshots/desktop.png
   ```

#### Only if the copy needs them

- The page reads or writes the database: `pnpm db:setup && pnpm db:migrate`.
- `pnpm verify` reports that the browser executable does not exist: install
  Chromium as in [Setup](#setup).
- Stored secrets instead of temporary ones: [Infisical](#infisical-for-a-copy).
- A feature under strict rules: [production rules](docs/production-rules.md).

#### Keep or discard it

- **Keep:** go on building in the copy. Before real users or a network reach it, go
  through [Before exposing this to a network](DECISIONS.md#before-exposing-this-to-a-network).
- **Discard:** stop the servers. Check that `docker compose config | grep '^name:'`
  names the copy, not the template, then run `docker compose down --volumes`, which
  deletes its container and data, and delete the folder.

### Infisical for a copy

Create an Infisical project for the copy, then link it. The owner does this;
`infisical init` asks which project.

```bash
infisical init
git -C <template> show main:.infisical.json | grep workspaceId   # the template's
grep workspaceId .infisical.json                                 # must differ
pnpm secrets:init
```

Then commit `.infisical.json`; it holds no secret.

## Secrets

`BETTER_AUTH_SECRET` and `MCP_TOKEN` come from [Infisical](https://infisical.com),
project `app-template`, environment `dev`. You need its
[CLI](https://infisical.com/docs/cli/overview) and a login:

```bash
infisical login     # once per machine
pnpm secrets:init   # once per Infisical environment: creates the missing secrets
pnpm dev            # reads them through `infisical run`
```

- `.infisical.json` links the clone to the project. It is in Git and holds no
  secret; only a new project needs `infisical init`.
- `INFISICAL_ENV=staging pnpm start` uses another environment.
- If both variables are already set (shell, CI), Infisical is not used.
- `pnpm auth:generate` needs the secrets too, the other scripts do not.

After a change to `src/server/schema.ts`: `pnpm db:generate --name <name>`, then
`pnpm db:migrate`.

## Checks

`pnpm verify` runs every lane, also after another one failed, and ends with a
summary of results and durations. It exits non-zero if any lane failed. Each run
adds one line to the ignored `.verify-log.jsonl`.

| Lane | Alone | Checks |
| --- | --- | --- |
| `spec:check` | `pnpm spec:check:branch` | Features under [production rules](docs/production-rules.md); green without any |
| `lint` | `pnpm lint` | ESLint; warnings fail too |
| `format` | `pnpm check` (fix: `pnpm format`) | Prettier |
| `test:server` | `pnpm test:server` | `tests/integration/`, Node, test database |
| `test:client` | `pnpm test:client` | `tests/client/`, components in Chromium |
| `build` | `pnpm build` | Production build |
| `typecheck` | `pnpm typecheck` | `tsc`; in `verify` after the build |
| `test:e2e` | `pnpm test:e2e` (builds first) | `tests/e2e/` against `pnpm start`; in `verify` after the build and `test:server` |

`pnpm test` runs both Vitest projects.

One file, or one test by name:

```bash
pnpm test:server tests/integration/env.test.ts
pnpm test:client tests/client/stack-check-button.test.tsx
pnpm test:e2e tests/e2e/layout.spec.ts
pnpm test:server -t "dev server binds"
```

A Vitest test times out after 5 s (15 s in the browser project), a Playwright test
after 30 s and each of its assertions after 5 s. Load large modules with a static
import at the top of the file, outside any timed test, as
`tests/integration/env.test.ts` does: on a busy machine the first import alone can
use up the limit.

For layout and motion checks, start with the template's [design baseline](DECISIONS.md#stack-check-page)
and [E2E coverage](DECISIONS.md#e2e). The layout test checks 320 and 375 px with
200% text before and after the action, including overflow inside the button.

E2E tests open a page with `gotoHydrated()` from `tests/e2e/helpers.ts`. The page
is rendered on the server, so it is visible before React listens; the helper waits
for `html[data-hydrated="true"]`, after which a click reaches React.

Prerequisites: the running PostgreSQL container and Chromium for Playwright. Each
run generates throwaway secrets unless the variables are set. The browser goes into Playwright's cache in your home directory,
which all projects share. Installing also deletes builds that Playwright no longer
sees in use, which can hit other projects. So install every time, also after a
Playwright update, with
`PLAYWRIGHT_SKIP_BROWSER_GC=1 pnpm exec playwright install chromium`.

The E2E tests start their own server on `PROD_PORT`, so that port must be free.
They use the test database. Do not run `pnpm test:server` at the same time in the
same checkout: both write to it.

## Two checkouts in parallel

A second clone or Git worktree needs other values for `DEV_PORT`, `PROD_PORT`,
`DATABASE_NAME` and `TEST_DATABASE_NAME`, in its own `.env` (copy `.env.example`)
or in the shell; the `POSTGRES_*` values stay the same. Then run `pnpm install` and `pnpm db:setup`
there. `pnpm verify` can then run in both at once.

Before you remove such a checkout, stop its servers and run `pnpm db:drop` in it.
It drops the two databases configured there and no other one. The default names
(`app_template`, `app_template_test`) are refused without `--yes-default`.

## Agents and experiments

- To build or try out anything, make an [independent copy](#independent-copy).
- Read [AGENTS.md](AGENTS.md) for the rules of every agent, and the
  [team table](docs/orchestrator.md#team) for agent roles and model defaults.
- For design, start with [DESIGN.md](DESIGN.md); the [stack check
  design](DECISIONS.md#stack-check-design) is a worked example.
- For skills, plugins and MCP servers, follow the per-clone setup and loading
  instructions in [Agent tooling](docs/tooling.md#once-per-clone).
- For the strict flow and its dry runs, use the [production
  rules](docs/production-rules.md) and the [orchestrator guide](docs/orchestrator.md).
  For comparisons and cold starts, use the [model routing guide](docs/model-routing-review.md).

### Check that the roles are found

The role files are in `.claude/agents/` and `.codex/agents/`. Once per clone,
start `claude` and `codex` in the repository root and accept the trust question.
Codex loads project roles and config after this repository has been trusted.
Restart the client after editing a role definition. Use the full project role
name, such as `design-agent`, to distinguish it from similarly named personal
roles.

```bash
# Claude Code (one small request): planning, research, implementation, review,
# documentation, next to the built-in agents
claude -p "Reply with OK." --model claude-haiku-5-5 --no-session-persistence \
  --strict-mcp-config --output-format stream-json --verbose |
  grep -o '"agents":\[[^]]*\]'

# Codex (no request): design, planning, research, implementation, review,
# documentation
codex debug prompt-input x |
  grep -oE '(design|planning|research|implementation|review|documentation)-agent: \{'
```

Neither client has a command that only lists project roles: Claude Code reports
them when a session starts, Codex offers them to the model in `spawn_agent`. To
check Codex before you trust the clone, trust it for this one call:

```bash
codex debug prompt-input -c "projects={\"$PWD\"={trust_level=\"trusted\"}}" x |
  grep -oE '(design|planning|research|implementation|review|documentation)-agent: \{'
```

Decisions and pinned versions: [DECISIONS.md](DECISIONS.md).
