// Checks the specs of a feature under production rules (`pnpm spec:check`).
// Rules: docs/production-rules.md. A `GATE.md` in `specs/<NNN-slug>/` puts a
// feature under them; without one, specs and branches may look any way they like.
//
//   pnpm spec:check <NNN-slug>                     Gate A
//   pnpm spec:check <NNN-slug> --require-approved  Gate A and the Gate C approval
//   pnpm spec:check --all                          Gate A for every such feature
//   pnpm spec:check --branch                       the rule for this Git branch,
//                                                  a lane of `pnpm verify`
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { checkSections, flatten, isPlaceholder, parse } from "./sections.mjs"

// pnpm runs scripts in the root of the repository; the tests use their own.
const root = process.cwd()

const SPECS = ["design.md", "logic.md", "db.md", "animation.md"]
const STATUSES = ["draft", "complete", "approved"]
const FEATURE_ID = /^\d{3}-[a-z0-9]+(-[a-z0-9]+)*$/

/** The file that puts a feature under production rules. */
const GATE = "GATE.md"

// --- Gates A and C ---------------------------------------------------------

function checkStatus({ meta }, wanted) {
  if (!STATUSES.includes(meta.status)) {
    return [`status must be one of ${STATUSES.join(", ")}`]
  }
  return STATUSES.indexOf(meta.status) < STATUSES.indexOf(wanted)
    ? [`status is ${meta.status}, needs ${wanted}`]
    : []
}

function checkApproval(gate) {
  const lines = gate.sections
    .filter(({ name }) => /^gate c\b/i.test(name))
    .flatMap((section) => section.lines)
  const value = (label) => {
    const line = lines.find((other) => other.startsWith(`- ${label}:`))
    return line?.slice(label.length + 3).trim() ?? ""
  }
  const problems = []
  if (isPlaceholder(value("Approved by"))) {
    problems.push('Gate C: "- Approved by:" does not name who approved')
  }
  const date = value("Approved on")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isDate(date)) {
    problems.push('Gate C: "- Approved on:" needs a date as YYYY-MM-DD')
  }
  return problems
}

/** Also refuses days that do not exist, such as 2027-02-30. */
function isDate(text) {
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)
}

/**
 * Prints one line per file and returns whether all are in order. `read` gets a
 * path in the repository and returns the text, or undefined without the file.
 */
function checkFeature(id, { requireApproved = false, read = readLocal } = {}) {
  const gates = requireApproved ? "Gate A and approval" : "Gate A"
  console.log(`${id} (${gates})`)
  let ok = true
  const report = (name, problems) => {
    if (problems.length) ok = false
    console.log(`  ${problems.length ? "FAIL" : "ok  "} ${name}`)
    for (const problem of problems) console.log(`         ${problem}`)
  }
  const check = (name, inspect) => {
    const source = read(`specs/${id}/${name}`)
    if (source === undefined) return report(name, ["file is missing"])
    const file = parse(source)
    const problems = inspect(file, loadTemplate(name))
    if (file.meta.feature !== id) {
      problems.unshift(`front matter must have "feature: ${id}"`)
    }
    report(name, problems)
  }

  let research = false
  check("brief.md", (file, template) => {
    const problems = checkSections(file, template, { optional: false })
    const section = file.sections.find(
      ({ name }) => name.toLowerCase() === "research needed"
    )
    const own = section?.lines.filter((line) => !line.trim().startsWith(">"))
    const answer = /^(yes|no):\s*(.*)$/i.exec(flatten(own ?? []))
    research = answer?.[1].toLowerCase() === "yes"
    if (section && (!answer || isPlaceholder(answer[2]))) {
      problems.push(
        'section "Research needed": answer "Yes: <reason>" or "No: <reason>"'
      )
    }
    return problems
  })
  if (research) {
    check("research.md", (file, template) => [
      ...checkStatus(file, "complete"),
      ...checkSections(file, template, { optional: false }),
    ])
  }
  for (const name of SPECS) {
    check(name, (file, template) => [
      ...checkStatus(file, requireApproved ? "approved" : "complete"),
      ...checkSections(file, template, { optional: true }),
    ])
  }
  check(GATE, (file) => (requireApproved ? checkApproval(file) : []))
  return ok
}

function readLocal(path) {
  const file = join(root, path)
  return existsSync(file) ? readFileSync(file, "utf8") : undefined
}

function loadTemplate(name) {
  const source = readLocal(`specs/_template/${name}`)
  if (source === undefined)
    throw new Error(`specs/_template/${name} is missing`)
  return parse(source)
}

/**
 * Whether a feature is under production rules. `GATE.md` on `main` counts too:
 * otherwise a branch could switch the check off by deleting it.
 */
function hasGate(id, main) {
  const path = `specs/${id}/${GATE}`
  return (
    existsSync(join(root, path)) ||
    (main !== undefined &&
      git("cat-file", "-e", `${main}:${path}`) !== undefined)
  )
}

/** The folders in `specs/` that are under production rules. */
function gatedFolders(main) {
  const folder = join(root, "specs")
  if (!existsSync(folder)) return []
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "_template")
    .map((entry) => entry.name)
    .filter((id) => hasGate(id, main))
    .sort()
}

function checkAll(main) {
  const ids = gatedFolders(main)
  if (ids.length === 0) console.log("No feature is under production rules.")
  // No short circuit: report every feature.
  return ids
    .map((id) => {
      if (FEATURE_ID.test(id)) return checkFeature(id)
      console.log(`${id}\n  FAIL the folder name must be <NNN-slug>`)
      return false
    })
    .every(Boolean)
}

// --- The rule for a branch -------------------------------------------------

/** Output of a Git command, or undefined if it failed. */
function git(...args) {
  const { status, stdout } = spawnSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
  return status === 0 ? stdout : undefined
}

function fail(message) {
  console.log(`FAIL ${message}`)
  return false
}

/** Local `main`, else `origin/main`; undefined without either or without Git. */
function findMain() {
  return ["refs/heads/main", "refs/remotes/origin/main"].find(
    (ref) => git("rev-parse", "--verify", "-q", ref) !== undefined
  )
}

function checkBranch() {
  // Empty on a detached HEAD and outside Git.
  const branch = git("symbolic-ref", "--short", "-q", "HEAD")?.trim() ?? ""
  const main = findMain()
  if (branch !== "main" && !main && gatedFolders().length) {
    return fail("there is no branch main to compare with")
  }
  // In any case, so that `feature/001-Demo` does not get past the gate.
  const id = /^feature\/(.+)$/i.exec(branch)?.[1].toLowerCase() ?? ""
  if (FEATURE_ID.test(id) && hasGate(id, main)) {
    return checkFeatureBranch(branch, main)
  }
  return checkAll(main)
}

function checkFeatureBranch(branch, main) {
  const id = branch.slice("feature/".length)
  if (!branch.startsWith("feature/") || !FEATURE_ID.test(id)) {
    return fail(`branch "${branch}" must be named feature/<NNN-slug>`)
  }
  if (!existsSync(join(root, "specs", id))) {
    return fail(`specs/${id}/ is missing: no feature without approved specs`)
  }
  // The approval counts as it is on main. On its own branch, a feature could
  // approve itself.
  const read = (path) => git("show", `${main}:${path}`)
  if (git("cat-file", "-e", `${main}:specs/${id}`) === undefined) {
    return fail(
      `specs/${id}/ is not on main: approved specs are committed there before the feature branch starts`
    )
  }
  console.log("Specs as they are on main:")
  const approved = checkFeature(id, { requireApproved: true, read })

  const different = ["brief.md", ...SPECS].filter((name) => {
    const path = `specs/${id}/${name}`
    return readLocal(path) !== read(path)
  })
  for (const name of different) {
    fail(
      `specs/${id}/${name} differs from main: a changed spec goes through Gates A to C on main first`
    )
  }
  return approved && different.length === 0
}

// --- Command line ----------------------------------------------------------

const args = process.argv.slice(2)
const requireApproved = args.includes("--require-approved")
const [target, ...rest] = args.filter((arg) => arg !== "--require-approved")

let ok
if (rest.length === 0 && target === "--all" && !requireApproved) {
  ok = checkAll(findMain())
} else if (rest.length === 0 && target === "--branch" && !requireApproved) {
  ok = checkBranch()
} else if (rest.length === 0 && FEATURE_ID.test(target ?? "")) {
  ok = checkFeature(target, { requireApproved })
} else {
  ok = fail(
    "usage: pnpm spec:check <NNN-slug> [--require-approved] | --all | --branch"
  )
}
console.log(ok ? "spec:check passed" : "spec:check FAILED")
process.exitCode = ok ? 0 : 1
