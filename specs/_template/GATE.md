---
feature: NNN-slug
owner: Orchestrator
status: draft
---

# Gate

Process and rules: `docs/production-rules.md`. Only the orchestrator writes this file.

## Specs

- [ ] `design.md` complete
- [ ] `logic.md` complete
- [ ] `db.md` complete
- [ ] `animation.md` complete

## Gate A: completeness

> `pnpm spec:check NNN-slug`

- Result:
- Checked on:

## Gate B: consistency

> The Review Agent checks the four specs against each other and against the brief. Each finding has a severity: `docs/production-rules.md`, Severity.

- Result:
- Reviewer model:
- Checked on:
- Findings:

## Gate C: owner approval

> Only the owner approves. Name the person and the date (YYYY-MM-DD); `--require-approved` reads both lines.

- Approved by:
- Approved on:

## Log

> One row per step and per repeated step. Write start and end down when they happen; model and effort come from the worker's start receipt; write `not reported` in Effort when the receipt does not state it. `docs/production-rules.md` says where the number of verify runs comes from.

| Step | Role | Model used | Effort | Start | End | Parallel runs | `pnpm verify` runs until green | Escalations and reason | Review findings by severity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## Manual checks

> One line per `Manual check (owner):` in the specs: who did it, on which date and commit, what was observed with and without the negative control. Write "none" if the specs have no such line.

## Closed

- Merged as:
- Worktree and databases removed on:
