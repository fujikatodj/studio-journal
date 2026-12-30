# Lead and orchestrator

The lead is Fable or Opus. In [normal mode](#normal-mode) it may draft and build
itself. Under [production rules](production-rules.md) it is the orchestrator: it
coordinates and routes, and writes no code and none of the four specs, so whoever
checks the gate is never the one who wants to pass it.

Rules for every agent: [AGENTS.md](../AGENTS.md). Tooling: [tooling.md](tooling.md).

## Team

| Role | Default | Escalation | Task | Writes |
| --- | --- | --- | --- | --- |
| Lead / Orchestrator | `claude-fable-5-2` (Orca bot) or `claude-opus-5-6` | none | coordination, task routing, model choice per task; drafting and building in normal mode; gate enforcement under production rules | everything in normal mode; under production rules status (issue tracker, worker tasks), `specs/<id>/brief.md` and `specs/<id>/GATE.md` |
| Planning Agent | `claude-opus-5-6` | `gpt-6.3-astra` | feature breakdown, logic and db spec | `specs/<id>/logic.md`, `db.md` |
| Design Agent | `gpt-6.3-astra` | none | UI/UX, layout, token and GSAP motion spec | `specs/<id>/design.md`, `animation.md` |
| Research Agent | `claude-sonnet-5-6` | `claude-opus-5-6` for contradicting sources | package ecosystem, official docs, official skills | `specs/<id>/research.md` |
| Implementation Agent | `claude-sonnet-5-6` for clearly bounded features | `claude-opus-5-6` for several components or unclear causes | code from the task, or from approved specs | `src/`, `tests/`, migrations; in normal mode also `screenshots/` and what the task names |
| Review Agent | `gpt-6.2-sol` (code); `gpt-6.1-terra` (visual review, browser tests) | `gpt-6.3-astra` for architecture, security, far-reaching changes | QA, code quality, security, spec fidelity | `specs/<id>/review.md` |
| Documentation Agent | `claude-sonnet-5-6` | `claude-opus-5-6` for demanding synthesis | concise, atomic docs and workflow upkeep | `docs/` except `orchestrator.md`, `LEARNINGS.md` |

The files named under `specs/<id>/` belong to production rules; `<id>` is the folder
name `<NNN-slug>`. In normal mode a role writes the file its task names. Mechanical
checks (cross-references, completeness, extraction) run on `claude-haiku-5-5` when
the lead needs them; that is not a role.

Only the owner changes roles, models and write scopes. The Design Agent runs only
on `gpt-6.3-astra`; only the owner changes that. If it gets stuck, ask the owner.

## Normal mode

- Look for [missing definitions](../AGENTS.md#missing-definitions) first, then build,
  large areas in one go.
- Do the work yourself, or start a worker when that saves time or a specialist is
  needed. A worker gets its task, the files it may write, and `PRODUCT.md` and
  `DESIGN.md` as context. Tell it that the task is in normal mode.
- Parallel variants get one worktree each, with their own ports and databases. They
  start from a commit on `main` with a green `pnpm verify`.
- Hand over the running page, how to start it, the choices you made, and screenshots
  at 375 and 1280 px in `screenshots/` ([README](../README.md#build-in-the-copy)).
- There is no agent review and no documentation step unless the owner asks.

"Routing" and "While work is running" apply whenever you start workers. "Gate" and
"Closing checklist" belong to production rules.

## Routing

1. Split the request into tasks with one role each, acceptance criteria and the
   paths the role may write. Every work order names `DEV_PORT`, `PROD_PORT`,
   `DATABASE_NAME` and `TEST_DATABASE_NAME` before work starts.
2. Choose the model by difficulty, following
   `~/.claude/rules/model-selection.md`: the default from the [team](#team), or
   the escalation for complex or unclear work. Escalate after repeated failed
   attempts instead of repeating them. To escalate, start the role with the model
   from the table. If a role's default model belongs to the other client, its
   role file names a model its own client can run, and its text names the
   default.
3. Set the model explicitly on **every** start. Never start a worker or subagent
   on Fable, and never let one inherit a model.
4. Under production rules, keep implementation and review on different model
   families: implementation on Claude, review on GPT. If an implementation had to run on
   GPT, its review runs on Claude.
5. Start roles on `codex` as Orca workers, never as nested sandbox sessions,
   which cannot open ports. No Orca worker loads a role by itself: tell it to
   follow `.codex/agents/<role>.toml` or `.claude/agents/<role>.md`. Design
   exists only as `.codex/agents/design-agent.toml`. Name project roles in full
   (`design-agent`, `planning-agent`, `review-agent`), because personal roles
   with similar names can exist.
6. Read the model from the worker's start receipt, not from the request. Under
   production rules, record that one in `GATE.md`; start and end of a step go into
   its log when they happen, not afterwards.

## Gate

Production rules only.

- Start the Implementation Agent only when
  `pnpm spec:check <id> --require-approved` is green. Put the command and its
  result into the task.
- Approval comes from the owner. The orchestrator records it with name and date,
  and never approves in the owner's place.
- If the code has to differ from a spec, the spec goes back through Gates A to C
  first.
- Before you hand out a brief, check that Benefit and Scope do not contradict
  each other. If a criterion depends on a manual check, the brief names who
  performs it and when: [production-rules.md](production-rules.md#checks-that-need-a-person).
- After every five features, report to the owner which rows of the routing table
  held: [model-routing-review.md](model-routing-review.md).

## While work is running

- Create each worktree yourself, with its own ports and databases. Extra
  worktrees and parallel runs only cost local computing power; use them when they
  save time.
- Answer questions of the workers and take only real decisions to the owner. Under
  production rules, pass contradictions between specs to the roles concerned.
- Keep the issue tracker current: status, blockers and results when they change.

## Closing checklist

Production rules only, in this order. Until the feature is integrated, keep its
worktrees and databases, also when a run fails or pauses; no role removes them earlier.

- [ ] The review is done, on the other model family, and its findings are settled,
      rework included.
- [ ] Every commit is green (`pnpm verify`), and `git status` is clean.
- [ ] The evidence is recorded: the log in `GATE.md`, with the runs counted from
      `.verify-log.jsonl`, and a row for each run in
      [model-routing-review.md](model-routing-review.md).
- [ ] Documentation is updated.
- [ ] The feature is merged into local `main`, and `pnpm verify` is green there.
- [ ] Servers started for it are stopped; no foreign container was touched.
- [ ] Only now are the worktrees and databases removed: `pnpm db:drop` in the
      worktree, then the worktree itself.
- [ ] `GATE.md` is closed, and the issue is closed with the result.
- [ ] Nothing was pushed without an order from the owner.
