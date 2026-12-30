# AGENTS.md

Instructions for every agent in this repository. `CLAUDE.md` only imports this
file; change rules here.

## Scope

In a copy, build what the owner asks for; the start page is no limit. Use sample
data until the owner wants real data or outside access. The template itself (`name`
in `package.json` is `app-template`) gets no product pages: copy it first.

Before changing the stack, read its section in `DECISIONS.md`.

## Modes

- **Normal mode** is the default. The lead may draft and build everything itself,
  large areas in one go. No gates, decision records or agent review; any branch
  name is fine. Reasons for UI deviations go into `DESIGN.md`.
- **Production rules** (`docs/production-rules.md`) apply only when the owner asks,
  per feature. `GATE.md` in `specs/<NNN-slug>/` switches the strict check on;
  never delete it for a green check.

## Missing definitions

Before building, read the request, `PRODUCT.md`, `DESIGN.md`, the schema, the
components and any spec. Every form of spec counts, also a chat message.
- A definition is missing only if the work needs it, no file, component, token or
  documented default answers it, and a wrong guess means rebuilding. Typical:
  stored data and its relations, who may see or change it, the pages and main
  flow of a new product, a new visual direction, paid or external services.
- Nothing missing: build, and name your choices in the report.
- Something missing: draft it all at once from what exists, in `PRODUCT.md`,
  `DESIGN.md` or `specs/<topic>.md`. Show it once, assumptions marked, for one
  approval. Meanwhile build what does not depend on it.
- Bring in a specialist only where your draft stays uncertain: `planning-agent`
  for data with tenants, versions or existing rows, `design-agent` for a new
  visual direction. Sample data in the code needs no database definition.

## Commands

- `pnpm verify` runs every check and must be green before every commit.
- After a schema change, run `pnpm db:generate --name <name>`, then
  `pnpm db:migrate`.
- `pnpm auth:generate` rewrites `src/server/auth-schema.ts`. Never edit that file
  by hand.
- Run `pnpm secrets:init` only when the owner asks. It creates secrets in
  Infisical.
- Install Playwright browsers only with `PLAYWRIGHT_SKIP_BROWSER_GC=1`; otherwise
  the install can delete browser builds other projects use.

## Code

- Import GSAP only through `src/lib/gsap.ts`. Never use `autoAlpha`: it hides
  content from screen readers.
- Keep content visible without JavaScript and when the bundle fails to load.
- Wrap database and other infrastructure work in `withInfrastructure()`.
  Otherwise Start sends the SQL to the caller with the error message.
- Log failures with `logFailure()`, never the exception or its message: they can
  contain values.
- Test observable behaviour and real output, not markup details. Normal mode needs
  one browser test: page and main flow work, no console errors. Delete the
  tests of replaced pages before the next `pnpm verify`.
- Under production rules and for the template's own scripts, show once that a new
  check fails when it should (negative control).

## Environment

- Read configuration from `process.env` only in `src/server/env.server.ts`. Add new
  variables to its schema, with a default in `defaults`, and to `.env.example`.
- Never write `.env`. Set overrides for ports and database names in the shell.
- Add new secrets to `secretsSchema` and `scripts/secret-names.ts`, without a
  default. Call `getSecrets()` only in code of the running server: the build and
  the tools must work without secrets.
- Start scripts that need secrets through `scripts/with-secrets.ts`. Tests and
  `pnpm verify` need no Infisical.
- Never print, log or commit a secret value. Never run `infisical secrets`,
  `infisical secrets get`, `infisical export` or `infisical run -- env`: they print
  values.
- Keep `HOST` a loopback address. Exceptions: "Network bind" in `DECISIONS.md`.
  Starting `.output/server/index.mjs` directly bypasses the check.

## Worktrees and containers

- Give every worktree and every copy its own `DEV_PORT`, `PROD_PORT`,
  `DATABASE_NAME` and `TEST_DATABASE_NAME`, then run `pnpm db:setup`. In a copy,
  only if its pages use the database.
- Do not rely on an error for a taken port: some conflicts only cause a warning.
- The worktrees of a checkout share one PostgreSQL container: keep
  `COMPOSE_PROJECT_NAME` and `POSTGRES_*` the same in them. An independent copy
  has its own: run `pnpm isolation:check` there before any database command
  (`README.md`).
- Never stop or remove a container that this checkout did not create.
- Feature worktrees belong to the lead: it creates them and removes them, with
  their databases, only after the work is merged. Never earlier.
- Whoever creates another worktree, clone or database removes it before
  reporting, except what the owner still has to judge in a copy.

## Commits

`type: subject` with `feat`, `fix`, `refactor`, `test`, `docs` or `chore`:
lower-case imperative, an issue at the end as `(DEV-123)`. A body says why. Every
commit on `main` is green.

## Agents

- Name the model explicitly at every start of a worker or subagent. Never use
  Claude Fable 5.2 for one; it is only the lead.
- Roles, models, escalation and start rules: `docs/orchestrator.md`.
- Role files in `.claude/agents/` and `.codex/agents/` have the same content apart
  from the model section. Change both together. Design exists only for Codex.
- Do not write custom skills or plugins. Admit new tooling sources only through
  `docs/tooling.md`.

<!-- intent-skills:start -->
## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:
- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->
