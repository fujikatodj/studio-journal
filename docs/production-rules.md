# Production rules

The strict flow for a feature: four specs, the owner's approval, negative controls
and an independent review. It applies only when the owner asks for it; otherwise
normal mode applies ([AGENTS.md](../AGENTS.md#modes)). Roles, models and duties of
the orchestrator, who is the lead here: [orchestrator.md](orchestrator.md).

**Switch it on:** copy `specs/_template/` to `specs/<NNN-slug>/`. The `GATE.md` in
that folder puts the feature under these rules, and `pnpm verify` checks it from
then on. Do this first: without the folder nothing is checked.

**Switch it off:** only when the owner says so. Move what is worth keeping to
`specs/<topic>.md` and remove the folder on `main`.

A concept from a copy may keep growing there. It is rebuilt only when the owner
wants it under these rules: `PRODUCT.md`, `DESIGN.md` and the screenshots move
over, not the code.

## Steps

There is no implementation before all four specs (design, logic, db, animation) are
complete and approved.

| # | Step | Who | Result |
| --- | --- | --- | --- |
| 1 | Intake | Orchestrator | `specs/<NNN-slug>/` as a copy of `specs/_template/`, with `brief.md` filled in |
| 2 | Research, if the brief says "Yes" | Research Agent | `research.md` from official sources |
| 3 | Specs, in parallel | Planning Agent: `logic.md`, `db.md`. Design Agent: `design.md`, `animation.md` | Four specs with `status: complete`; contradictions are settled through the orchestrator |
| 4 | Gate A, completeness | Orchestrator runs `pnpm spec:check <NNN-slug>` | Green, or back to step 3 |
| 5 | Gate B, consistency | Review Agent checks the four specs against each other and the brief, including the [Gate B list](#gate-b) | Result, recorded in `GATE.md` by the orchestrator; contradictions go back to step 3 |
| 6 | Gate C, approval | Owner decides, orchestrator records | `status: approved` in all four specs, name and date in `GATE.md`, committed on `main` |
| 7 | Implementation | Implementation Agent, only with a green `pnpm spec:check <NNN-slug> --require-approved` | Code and tests on `feature/<NNN-slug>`, in a worktree the Orchestrator creates, with its own ports and databases |
| 8 | Review | Review Agent, on another model family than the implementation | `review.md`; findings go back to step 7 |
| 9 | Documentation | Documentation Agent | Updated pages, `LEARNINGS.md`, a row per run in [model-routing-review.md](model-routing-review.md) |
| 10 | Close | Orchestrator | After review, rework and recorded evidence: merged locally without a push, `pnpm verify` green on `main`; only then worktree and databases removed, `GATE.md` completed |

Specs reach `main` only when Gate A is green, because `pnpm verify` checks every
folder with a `GATE.md` there. Until then they stay uncommitted or on a branch such as
`docs/<NNN-slug>`, where `verify` is red while a spec is a draft.

## Gate B

The Review Agent's list is in its role file. Two points carry the most weight:

- Every acceptance criterion in the brief has at least one planned test with a
  negative control in a spec: an automated test, or a `Manual check (owner):`
  line.
- Every `Assumption (...)` line agrees with the spec it names.

## Severity

Every finding, at Gate B and in the review, has one of three severities:

| Severity | Meaning |
| --- | --- |
| blocker | Must be fixed before approval or merge |
| should fix | A real defect or gap that does not block on its own: fix it, or record why not |
| note | An observation; nothing has to change |

## Assumptions about another spec

Specs are written in parallel. What one spec takes for granted about another one
goes on its own line, starting with the name of the spec it is about:

```md
Assumption (design): the value is shown as whole milliseconds with "ms".
```

The names are `design`, `logic`, `db` and `animation`. Gate B compares each line
with the named spec; an assumption that spec does not confirm is a finding.

## Checks that need a person

A screen reader, a real device or anything else no test can drive is written into
the spec as a line of its own, with what to listen or look for and the negative
control:

```md
Manual check (owner): with VoiceOver, one click reads the whole result once. Negative control: delay one value; it is read as a second announcement.
```

- An acceptance criterion may depend on such a check only if the brief names who
  performs it and when: after the implementation and before the review ends.
- The orchestrator asks that person and records the result under "Manual checks"
  in `GATE.md`.
- The Review Agent treats a manual check without a recorded result as a blocker
  ([Severity](#severity)).

## Checking a migration before approval

The Planning Agent may generate a migration to check its SQL, in a throwaway
clone outside the repository:

```bash
git clone --no-local --single-branch --branch main <repository> <folder>
cd <folder> && pnpm install --frozen-lockfile
# change src/server/schema.ts in this folder
pnpm db:generate --name <name>
```

Read the SQL, put what matters into `db.md` and remove the folder. Nothing
generated is committed before approval. Applying the migration needs databases of
the folder's own (see "Two checkouts in parallel" in [README.md](../README.md));
drop them with `pnpm db:drop` before removing the folder.

## Dry runs and discarded features

A dry run takes a throwaway clone with its own ports and databases through the
same steps. A feature that is discarded, after a dry run or for any other reason,
leaves no folder with a `GATE.md` on `main`: `pnpm verify` would check it, and an
approved spec would describe code that does not exist. What stays is one row per run in [model-routing-review.md](model-routing-review.md), with
"(dry run, discarded)" or "(discarded)" after the feature name. Copy the values
from `GATE.md` and `.verify-log.jsonl` before the clone is removed.

## If the code has to differ from a spec

The implementation stops. The spec is set back to `draft`, changed and taken
through Gates A to C again on `main`; then the feature branch merges `main` and
goes on. The code is never adapted silently, not even for a small deviation.

## Writing a spec

- Each file has `feature`, `owner` and `status` (`draft`, `complete`, `approved`)
  in its front matter. The author sets `complete`. The orchestrator sets
  `approved`, and only after the owner's decision.
- Every heading of the template stays. The lines starting with `>` are guidance:
  replace them or write below them. Left alone, they count as empty, as do
  `TODO` and a bare "None".
- A section that does not apply contains only this line. On a section with
  subsections it covers them all:

  ```md
  Not applicable: <reason>
  ```

- For a spec that does not apply as a whole, the same line stands directly under
  the title and no section is filled in. `status` is still needed.
- "Research needed" in the brief starts with `Yes:` or `No:` and a reason. After
  "Yes", Gate A also requires a complete `research.md`.

## The log in `GATE.md`

- **Model and effort** come from the start receipt of the worker, not from the
  request. If the receipt states no effort, write `not reported`.
- **Number of `pnpm verify` runs until green:** `scripts/verify.mjs` appends one
  line per run to `.verify-log.jsonl` in the worktree where it ran. Count the
  lines whose `startedAt` lies between start and end of the step, up to the first
  in which every lane has `passed`. The file is ignored by Git and goes with the
  worktree, so read it before step 10 removes the worktree.

## Enforcement

`pnpm verify` has a lane `spec:check` (`pnpm spec:check:branch`). It looks only at
folders in `specs/` with a `GATE.md`, here or on `main`: a branch cannot switch the
check off by deleting the file.

| Branch | The lane is green when |
| --- | --- |
| `feature/<NNN-slug>` of such a folder | The folder is on `main`, complete and approved with a Gate C record, and `brief.md` and the four specs are the same here as there |
| Any other branch, or a detached HEAD | Every such folder is named `<NNN-slug>` and passes Gate A |

`main` means the local branch, or `origin/main` where there is none. Without
either, the lane fails as soon as a folder has a `GATE.md`.

### What it cannot catch

- A feature the owner wants under these rules, but without the folder.
- Its code on another branch than `feature/<NNN-slug>`, or directly on `main`: any
  branch name is allowed. The reviewer and the orchestrator have to notice that.
- Code of a second feature on an approved feature branch.
- Whether the content of a spec is right or matches the code (Gate B and the
  review), or whether guidance that was slightly reworded says anything.
- Who really approved: `GATE.md` is text, and anyone who commits to `main` can
  write a name into it. It does not check that Gate B took place either.
- An approved spec that is changed on `main` without a new approval.
- A commit without `pnpm verify`. There are no Git hooks.
