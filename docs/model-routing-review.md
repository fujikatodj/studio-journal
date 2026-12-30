# Model routing review

The [team table](orchestrator.md#team) gives the current project defaults and
escalations. The owner alone changes the global routing rule
(`~/.claude/rules/model-selection.md`) or delegates that change to the
orchestrator. Work in this repository never edits that file.

## Runs

Under [production rules](production-rules.md) the Documentation Agent copies one row
per run of a role from `GATE.md`. See [the log](production-rules.md#the-log-in-gatemd)
for the source of each value and [Severity](production-rules.md#severity) for review
findings.

| Feature | Step | Role | Model (start receipt) | Effort | Duration | `verify` runs until green | Escalations and reason | Review findings by severity | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

Record concurrent work in Notes. For comparisons and cold-start runs, also
record the memory setting. A cold-start run starts a fresh session with the
task and this repository as its only project context. Disable agent memory
for an isolated run, or record that it was on.

## Comparison runs

When it is unclear whether the default model is good enough, run the same task
on the default and on the escalation model.

1. Make two single-branch clones. Git worktrees share objects and can expose
   the other run's solution.

   ```bash
   git clone --no-local --single-branch --branch main <repository> <folder>
   ```

2. Give each clone its own ports and databases. Place each clone out of reach of
   the other run, including any reference solutions.
3. Give both the same task and effort. Disable agent memory or record that it was on.
4. Give the Review Agent both results with the model identities removed from
   branches, commits and reports.
5. Add one row per run, with "comparison" and the verdict in Notes. Remove the
   clones and their databases after recording the results.

## Cadence

After every five features under production rules the orchestrator reports to the
owner which rows of the routing table held, which did not, and which had no runs.
