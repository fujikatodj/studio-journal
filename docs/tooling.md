# Agent tooling

Skills, plugins and MCP servers for the agents in this repository. **This file is
the only place where a new source is admitted.** A source may be added only if
the maintainers of a stack package publish it themselves, and only with a row
here. Custom skills and plugins are not allowed.

Everything is configured in the repository: `.claude/settings.json`,
`.claude/skills/`, `.mcp.json` for Claude Code; `.codex/config.toml`,
`.agents/skills/` for Codex; `package.json` and `pnpm-workspace.yaml` for both.
Checked at the primary sources on 2026-12-30, which is also the copy date of all
copied skills.

## Once per clone

`pnpm install` links the Drizzle skill. The rest needs you, because it writes to
your home directory:

1. Claude Code: start `claude` in the repository, trust the folder and approve
   the MCP servers. Then install the plugins that `.claude/settings.json`
   enables, and restart:

   ```bash
   claude plugin install gsap-skills@gsap-skills --scope project
   claude plugin install docker-skills@docker --scope project
   claude plugin install mcp-server-dev@claude-plugins-official --scope project
   ```

   If a marketplace is unknown, add it first, for example
   `claude plugin marketplace add docker/skills --scope project`.
2. Codex: start `codex` in the repository and trust the folder. Without trust it
   ignores `.codex/config.toml`.

## Admitted and configured

| Offer | Publisher and source | Version or commit | Claude Code | Codex | Roles |
| --- | --- | --- | --- | --- | --- |
| TanStack Start and Router skills, through Intent | TanStack, [TanStack/intent](https://github.com/TanStack/intent), skills in the npm packages | `@tanstack/intent` 0.5.7; skills of the installed packages | `intent-skills` block in `AGENTS.md`, allowlist `intent.skills` in `package.json` | same | Planning, Implementation, Review, Research |
| shadcn/ui skill | shadcn, [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | see copies | copy | copy | Design, Implementation, Review |
| shadcn/ui MCP | shadcn, [docs](https://ui.shadcn.com/docs/mcp) | `shadcn` 4.24.1 from `package.json` | `.mcp.json` | `.codex/config.toml` | Design, Implementation, Research |
| GSAP skills (8) | GreenSock, [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | plugin 1.0.0, not pinned; see copies | plugin `gsap-skills@gsap-skills` | copy | Design, Implementation, Review |
| Drizzle skill | Drizzle Team, [docs](https://orm.drizzle.team/docs/drizzle-kit-skills) | `drizzle-kit` 1.0.0-rc.6 from `package.json` | link by pnpm | link by pnpm | Planning, Implementation |
| Drizzle MCP | Drizzle Team, [docs](https://orm.drizzle.team/docs/drizzle-kit-mcp) | as above | `.mcp.json` | `.codex/config.toml` | Planning, Implementation, Review |
| Better Auth skills (4) | Better Auth, [better-auth/skills](https://github.com/better-auth/skills) | see copies; no license, see below | copy | copy | Planning, Implementation, Review |
| Better Auth docs MCP | Better Auth, [docs](https://better-auth.com/docs/ai-resources/mcp) | remote, `https://mcp.better-auth.com/mcp`, no login | `.mcp.json` | `.codex/config.toml` | Planning, Research, Implementation, Review |
| MCP development skills (3) | Anthropic, named as reference by the [MCP docs](https://modelcontextprotocol.io/docs/2026-07-28/develop/build-with-agent-skills.md), [source](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/mcp-server-dev) | plugin not pinned; see copies | plugin `mcp-server-dev@claude-plugins-official` | copy | Implementation |
| Playwright CLI skill | Microsoft, [docs](https://playwright.dev/docs/getting-started-cli) | `playwright` 1.66.1 from `package.json` | copy | copy | Implementation, Review |
| Playwright MCP | Microsoft, [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | `@playwright/mcp` 0.0.88 | `.mcp.json` | `.codex/config.toml` | Review, Implementation |
| Docker skills (11) | Docker, [docker/skills](https://github.com/docker/skills) | plugin 0.3.1, not pinned; see copies | plugin `docker-skills@docker` | copy | Implementation, Research, Review |
| Docker docs MCP | Docker, part of the plugin | remote, `https://ai-backend-service.docker.com/mcp`, no login | comes with the plugin | not configured; the `docker-docs` skill falls back to the website | Implementation, Research |
| ESLint MCP | ESLint, [docs](https://eslint.org/docs/latest/use/mcp) | `@eslint/mcp` 0.3.17 | `.mcp.json` | `.codex/config.toml` | Review, Implementation |

### Copied skills

The folders are byte-identical to the source at the commit. Do not edit them; to
update one, copy the whole folder from a newer commit and change this table.
ESLint and Prettier ignore them.

| Folders | Source path | Commit | In | License |
| --- | --- | --- | --- | --- |
| `shadcn` | `shadcn-ui/ui`, `skills/shadcn` | `00d00f6a6c64c5854dcfa5be1351d9f00c57383c` | `.claude/skills`, `.agents/skills` | [MIT](third-party-licenses/shadcn-ui.md) |
| `gsap-core`, `gsap-frameworks`, `gsap-performance`, `gsap-plugins`, `gsap-react`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-utils` | `greensock/gsap-skills`, `skills/` | `aed9cfd3277740755f6bfc1155c7aa645403b760` | `.agents/skills` | [MIT](third-party-licenses/gsap-skills.txt) |
| `build-mcp-server`, `build-mcp-app`, `build-mcpb` | `anthropics/claude-plugins-official`, `plugins/mcp-server-dev/skills/` | `c9308d8f85c0dd11919e9c9620743e5246980241` | `.agents/skills` | [Apache-2.0](third-party-licenses/mcp-server-dev.txt) |
| `docker-agent-config`, `docker-agent-deploy`, `docker-agent-run`, `docker-build-strategies`, `docker-compose-patterns`, `docker-destructive-guardrails`, `docker-docs`, `docker-project-foundations`, `docker-sandboxes-kits`, `docker-sandboxes-lifecycle`, `docker-sandboxes-network-credentials` | `docker/skills`, `skills/` | `80c327c9d2303393b0604aa04a61bfe84bb0e739` | `.agents/skills` | [Apache-2.0](third-party-licenses/docker-skills.txt) |
| `create-auth`, `best-practices`, `emailAndPassword`, `security` | `better-auth/skills`, `better-auth/` for the first three, `security` at the root | `20c9e88a5c007461a703f1c213572b073196113e` | `.claude/skills`, `.agents/skills` | **none**, see below |
| `playwright-cli` | npm `playwright-core` 1.66.1, `lib/tools/skills/playwright-cli`, written by `playwright cli install --skills` | the npm version | `.claude/skills`, `.agents/skills` | [Apache-2.0](third-party-licenses/playwright-LICENSE.txt), [NOTICE](third-party-licenses/playwright-NOTICE.txt) |

**The Better Auth skills have no license.** Their source repository contains no
license file, and [issue 22](https://github.com/better-auth/skills/issues/22),
which asks for one, is open (checked on 2026-12-30). So nothing expressly permits
the copy. The owner decided on 2026-12-30 to copy the skills anyway.

`drizzle` in both folders is a link into `node_modules`, which pnpm creates and
lists in the `.gitignore` next to it.

To check a copy against its source, compare the Git tree hashes; they must be
equal:

```bash
git rev-parse HEAD:.agents/skills/shadcn                 # here
git rev-parse 00d00f6a6c64c5854dcfa5be1351d9f00c57383c:skills/shadcn  # in a clone of the source
```

### Notes on use

- **TanStack Intent.** The allowlist names the two direct packages and the two
  whose skills theirs require (`start-client-core`, `router-core`). Intent hides
  all others. After changing it, run `pnpm exec intent install`. The skill text
  changes when a package is updated.
- **pnpm approve.** Approved: only `drizzle-kit` (`pnpm-workspace.yaml`). pnpm
  reports `@tanstack/react-router` and `@tanstack/react-start` as awaiting
  approval; that stays so, because Intent loads their skills.
- **Drizzle MCP.** Its tools can write migration files (`generate`, `up`,
  `pull`) and change the configured database (`push`). Planning and Review only
  use the reading ones. They act on the database of the environment the client
  was started with.
- **shadcn skill.** It calls `npx shadcn@latest`. Use `pnpm exec shadcn`, the
  pinned version.
- **Better Auth skills.** They suggest `npx auth@latest`, `drizzle-kit push` and
  `npm install`. Use `pnpm auth:generate`, `pnpm db:generate` and
  `pnpm db:migrate` instead. Three have another name inside than their folder:
  `better-auth-best-practices`, `email-and-password-best-practices` and
  `better-auth-security-best-practices`.
- **Playwright MCP.** `--isolated` keeps the browser profile in memory, so agents
  in several worktrees do not block each other. Output of the CLI and the server
  is ignored by Git.
- **No duplicates.** Claude Code gets GSAP, Docker and MCP development only as
  plugins, so these folders are not in `.claude/skills/`. It does not read
  `.agents/skills/`.

## Commands without configuration

- **TanStack CLI**, for documentation of all TanStack libraries, including those
  without skills:

  ```bash
  export TANSTACK_CLI_TELEMETRY_DISABLED=1   # telemetry is on by default
  npx @tanstack/cli search-docs "server functions" --library start --json
  npx @tanstack/cli doc start framework/react/guide/server-functions --json
  ```

- **MCP Inspector**, from the MCP project, for `/api/mcp`:
  `npx @modelcontextprotocol/inspector`. It can store tokens in the system
  keychain or in `~/.mcp-inspector/`. CLI mode against the production build
  (`pnpm build && pnpm start` in another terminal), with the token from Infisical:

  ```bash
  node scripts/with-secrets.ts sh -c 'npx -y @modelcontextprotocol/inspector@2.21.0 \
    --cli "http://127.0.0.1:${PROD_PORT:-3001}/api/mcp" --method tools/list \
    --header "Authorization: Bearer $MCP_TOKEN"'
  ```

  Keep the single quotes: only the child shell of `infisical run` expands the
  token, so it is not printed or saved in the shell history. It is an argument of
  the Inspector process while that runs, visible to your own processes.

- **Infisical CLI** (`infisical`), from Infisical,
  [docs](https://infisical.com/docs/cli/overview): CLI only, no skill or MCP
  configured. A prerequisite on the machine for `pnpm dev` and `pnpm start`, not a
  package of the stack. Agents use it only through the scripts in `package.json`;
  see "Environment" in `AGENTS.md`.

## Known, not configured

| Offer | Reason |
| --- | --- |
| Intent edit hooks (`intent hooks install`) | Would write only project files, but adds hooks to every session, and Codex users must trust them one by one. The block in `AGENTS.md` gives the same instruction |
| TanStack MCP, `https://tanstack.com/api/mcp` | Needs an API key and offers only npm statistics |
| Playwright Test Agents (`init-agents`) | Overwrites `.mcp.json` and creates `specs/README.md` in the folder of the feature specs |
| Skills in the MCP TypeScript SDK repository | For serving skills over MCP and for upgrading to SDK v2; neither is needed |
| Zod docs MCP | Hosted by a third party, and the endpoint was down |
| React DevTools for agents (`react-devtools-cdt-mcp`) | Experimental, and needs Chrome DevTools MCP, whose publisher is not in the stack |

## Gaps

These have no official skill, plugin or MCP server. Use their official
documentation only, and no third-party offer:

- TanStack Query, Form, Store, Pacer, Virtual (docs through the TanStack CLI)
- PostgreSQL
- Tailwind CSS
- Vite, Vitest, Testing Library
- Nitro
- pnpm

There is also no GSAP MCP server.

## Deviations from the maintainers' instructions

- **No third-party installer.** shadcn, GSAP and Docker also document
  `npx skills add`, a tool of another publisher. The folders are copied instead.
- **Pinned instead of `@latest`.** The MCP servers of shadcn and Drizzle run from
  `node_modules`, those of Playwright and ESLint in an exact version.
- **Project files instead of CLI setup.** `auth mcp`, `codex mcp add` and
  `codex plugin` write to the home directory, so the entries are written by hand.
  shadcn documents Codex only with the global file; the project file is
  documented by Codex.
- **Drizzle without `cwd`.** The documented Codex entry has an absolute path,
  which would break in every other clone. Start Codex in the repository root.
- **ESLint** documents neither client; the entries follow the clients' own docs.
- **Plugins are not pinned.** Claude Code installs the current state of a
  marketplace, so it can be newer than the copies for Codex.
