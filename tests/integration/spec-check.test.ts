import { spawnSync } from "node:child_process"
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

// Every test starts from the same fixture, which passes, breaks one thing in it
// and expects the check to fail for that reason.

const repository = resolve(import.meta.dirname, "../..")
const script = join(repository, "scripts/spec-check.mjs")
const feature = "specs/001-demo"
const specs = ["design.md", "logic.md", "db.md", "animation.md"]

let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "spec-check-"))
  cpSync(join(repository, "specs/_template"), join(root, "specs/_template"), {
    recursive: true,
  })
  cpSync(join(repository, "tests/fixtures/specs"), join(root, "specs"), {
    recursive: true,
  })
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

function run(command: string, args: Array<string>) {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
  })
  return { ok: status === 0, output: stdout + stderr }
}

const specCheck = (...args: Array<string>) =>
  run(process.execPath, [script, ...args])

function expectPass(...args: Array<string>) {
  const { ok, output } = specCheck(...args)
  expect(output).toContain("spec:check passed")
  expect(ok).toBe(true)
}

function expectFail(args: Array<string>, ...reasons: Array<string>) {
  const { ok, output } = specCheck(...args)
  for (const reason of reasons) expect(output).toContain(reason)
  expect(output).toContain("spec:check FAILED")
  expect(ok).toBe(false)
}

function write(path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}

/** Replaces text that must be there, so no test breaks nothing by accident. */
function edit(name: string, from: string | RegExp, to: string) {
  const path = join(root, feature, name)
  const before = readFileSync(path, "utf8")
  const after = before.replace(from, () => to)
  expect(after).not.toBe(before)
  writeFileSync(path, after)
}

function setStatus(status: string, names = specs) {
  for (const name of names) edit(name, /^status: .*$/m, `status: ${status}`)
}

test("the unchanged fixture passes", () => {
  expectPass("001-demo")
  expectPass("001-demo", "--require-approved")
  expectPass("--all")
})

describe("Gate A", () => {
  test("complete is enough, draft is not", () => {
    setStatus("complete")
    expectPass("001-demo")
    setStatus("draft", ["db.md"])
    expectFail(["001-demo"], "FAIL db.md", "status is draft, needs complete")
  })

  test("an unknown status fails", () => {
    setStatus("done", ["db.md"])
    expectFail(["001-demo"], "FAIL db.md", "status must be one of")
  })

  test.each([...specs, "brief.md", "GATE.md"])("%s must exist", (name) => {
    rmSync(join(root, feature, name))
    expectFail(["001-demo"], `FAIL ${name}`, "file is missing")
  })

  test("a feature without a folder fails", () => {
    expectFail(["002-missing"], "FAIL design.md", "file is missing")
  })

  test("the front matter must name the feature", () => {
    edit("logic.md", "feature: 001-demo", "feature: NNN-slug")
    expectFail(["001-demo"], "FAIL logic.md", 'must have "feature: 001-demo"')
  })

  test("a section must exist", () => {
    edit("logic.md", "## Auth", "## Something else")
    expectFail(["001-demo"], "FAIL logic.md", 'section "Auth": missing')
  })

  test("a heading in a code block is not a section", () => {
    edit("logic.md", "## Auth", "```md\n## Auth\n```")
    expectFail(["001-demo"], "FAIL logic.md", 'section "Auth": missing')
  })

  test.each(["", "<!-- Everyone may call it. -->", "TODO", "...", "None."])(
    "a section needs content: %j",
    (content) => {
      edit("logic.md", /Everyone may call it.*/, content)
      expectFail(["001-demo"], "FAIL logic.md", 'section "Auth": ')
    }
  )

  test("a UI state needs content of its own", () => {
    edit("design.md", /The text "No checks yet".*/, "")
    expectFail(["001-demo"], 'section "UI states > Empty": empty')
  })

  test("guidance may stay above the content, but is none itself", () => {
    const guidance =
      "> State who may do what, where it is enforced, and what everyone else gets."
    const content = "Everyone may call it, as with the existing check."
    edit("logic.md", content, `${guidance}\n\n${content}`)
    expectPass("001-demo")

    const problem = 'section "Auth": empty or unchanged guidance'
    edit("logic.md", content, "")
    expectFail(["001-demo"], problem)
    // Not even without the quote mark and with another line break.
    edit("logic.md", guidance, guidance.slice(2).replace("where", "\nwhere"))
    expectFail(["001-demo"], problem)
  })

  test("the untouched template fails in every section", () => {
    for (const name of readdirSync(join(root, "specs/_template"))) {
      const text = readFileSync(join(root, "specs/_template", name), "utf8")
      write(
        `specs/002-copy/${name}`,
        text
          .replace("feature: NNN-slug", "feature: 002-copy")
          .replace("status: draft", "status: complete")
      )
    }
    const { ok, output } = specCheck("002-copy")
    expect(ok).toBe(false)
    const leaves = ["brief.md", ...specs].flatMap((name) => {
      const text = readFileSync(join(root, "specs/_template", name), "utf8")
      const headings = [...text.matchAll(/^(##|###) (.+)$/gm)]
      return headings.filter(
        ([, level], index) =>
          level === "###" || headings.at(index + 1)?.[1] !== "###"
      )
    })
    expect(output.match(/empty or unchanged guidance/g)).toHaveLength(
      leaves.length
    )
  })

  test("research.md is needed only if the brief says so", () => {
    edit("brief.md", "No: every", "Yes: not every")
    expectFail(["001-demo"], "FAIL research.md", "file is missing")
  })

  test("the brief answers yes or no with a reason", () => {
    edit("brief.md", /No: every.*/, "No:")
    expectFail(["001-demo"], "FAIL brief.md", 'answer "Yes: <reason>"')
  })
})

describe("not applicable", () => {
  // The fixture marks two sections of db.md and all of animation.md.

  test.each(["", ":", ": <reason>", ": TBD"])(
    "a section needs a reason: %j",
    (rest) => {
      edit("db.md", /Not applicable: without.*/, `Not applicable${rest}`)
      expectFail(
        ["001-demo"],
        'section "Migrations and the way back": not applicable without a reason'
      )
    }
  )

  test("a whole spec needs a reason", () => {
    edit("animation.md", /Not applicable: .*/, "Not applicable:")
    expectFail(
      ["001-demo"],
      "FAIL animation.md",
      "not applicable without a reason"
    )
  })

  test("the marker excludes other content", () => {
    edit(
      "db.md",
      /Not applicable: without.*/,
      "Not applicable: no change.\n\nAdd a column."
    )
    expectFail(["001-demo"], "must be the only content")
  })

  test("a spec that is not applicable has no filled section", () => {
    edit("animation.md", /$/, "\n## Triggers\n\nA click.\n")
    expectFail(["001-demo"], 'section "Triggers": has content')
  })

  test("it covers the subsections of a section", () => {
    const states = /## UI states[\s\S]*(?=## Responsiveness)/
    edit("design.md", states, "## UI states\n\nNot applicable: no UI.\n\n")
    expectPass("001-demo")
    edit("design.md", "Not applicable: no UI.", "No UI.")
    expectFail(["001-demo"], 'section "UI states > Default": missing')
  })
})

describe("--require-approved", () => {
  test("complete but not approved fails", () => {
    setStatus("complete", ["animation.md"])
    expectPass("001-demo")
    expectFail(
      ["001-demo", "--require-approved"],
      "FAIL animation.md",
      "status is complete, needs approved"
    )
  })

  test.each([
    ["no name", "Approved by: Test Owner", "Approved by:"],
    ["a placeholder", "Approved by: Test Owner", "Approved by: <name>"],
    ["no date", "Approved on: 2026-12-30", "Approved on:"],
    ["an impossible date", "2026-12-30", "2026-02-30"],
    ["no Gate C section", "## Gate C", "## Gate D"],
  ])("a Gate C record with %s fails", (_, from, to) => {
    edit("GATE.md", from, to)
    expectPass("001-demo")
    expectFail(["001-demo", "--require-approved"], "FAIL GATE.md", "Gate C: ")
  })
})

describe("--all", () => {
  test("checks every feature", () => {
    cpSync(join(root, feature), join(root, "specs/002-other"), {
      recursive: true,
    })
    expectFail(["--all"], "002-other", 'must have "feature: 002-other"')
  })

  test("a folder with a gate needs a valid name", () => {
    write("specs/demo/GATE.md", "# Gate\n")
    expectFail(["--all"], "the folder name must be <NNN-slug>")
  })

  test("passes without features", () => {
    rmSync(join(root, feature), { recursive: true })
    expectPass("--all")
  })
})

test.each([[], ["_template"], ["../x"], ["--al"], ["001-demo", "--approved"]])(
  "wrong arguments fail: %j",
  (...args) => expectFail(args, "usage:")
)

describe("--branch", () => {
  function git(...args: Array<string>) {
    const identity = ["-c", "user.name=Test", "-c", "user.email=test@localhost"]
    const signing = ["-c", "commit.gpgsign=false"]
    const { ok, output } = run("git", [...identity, ...signing, ...args])
    if (!ok) throw new Error(output)
  }

  function commit() {
    git("add", "--all")
    git("commit", "--quiet", "--message", "Test")
  }

  beforeEach(() => {
    git("init", "--quiet", "--initial-branch", "main")
    write("src/app.ts", "export {}\n")
    commit()
  })

  test("main passes", () => expectPass("--branch"))

  test("a feature branch passes with specs that are approved on main", () => {
    git("switch", "--quiet", "--create", "feature/001-demo")
    write("src/feature.ts", "export {}\n")
    commit()
    expectPass("--branch")
  })

  test("a feature branch fails with specs that are only complete", () => {
    setStatus("complete")
    commit()
    expectPass("--branch")
    git("switch", "--quiet", "--create", "feature/001-demo")
    expectFail(["--branch"], "status is complete, needs approved")
  })

  test("a feature branch cannot approve itself", () => {
    setStatus("complete")
    commit()
    git("switch", "--quiet", "--create", "feature/001-demo")
    setStatus("approved")
    commit()
    expectPass("001-demo", "--require-approved")
    expectFail(["--branch"], "status is complete, needs approved")
  })

  test("a feature branch cannot bring its own specs", () => {
    git("switch", "--quiet", "--create", "feature/002-other")
    cpSync(join(root, feature), join(root, "specs/002-other"), {
      recursive: true,
    })
    commit()
    expectFail(["--branch"], "specs/002-other/ is not on main")
  })

  test("a feature branch cannot change an approved spec", () => {
    git("switch", "--quiet", "--create", "feature/001-demo")
    expectPass("--branch")
    edit("logic.md", "Two parallel calls", "Three parallel calls")
    expectFail(["--branch"], "logic.md differs from main")
  })

  test.each(["Feature/001-demo", "feature/001-Demo"])(
    "%s does not get past the gate of 001-demo",
    (branch) => {
      git("switch", "--quiet", "--create", branch)
      expectFail(["--branch"], "must be named feature/<NNN-slug>")
    }
  )

  test("the gate on main holds when a branch deletes it", () => {
    git("switch", "--quiet", "--create", "feature/001-demo")
    rmSync(join(root, feature, "GATE.md"))
    commit()
    expectPass("--branch")
    edit("logic.md", "Two parallel calls", "Three parallel calls")
    expectFail(["--branch"], "logic.md differs from main")
    rmSync(join(root, feature), { recursive: true })
    expectFail(["--branch"], "specs/001-demo/ is missing")
  })

  test("no other branch can delete the gate alone", () => {
    git("switch", "--quiet", "--create", "cms-app")
    rmSync(join(root, feature, "GATE.md"))
    commit()
    expectFail(["--branch"], "FAIL GATE.md", "file is missing")
    // A discarded feature leaves as a whole.
    rmSync(join(root, feature), { recursive: true })
    expectPass("--branch")
  })

  test("a gate needs a main to compare with", () => {
    git("branch", "--move", "fix/login")
    expectFail(["--branch"], "there is no branch main")
  })

  describe("without a gate", () => {
    beforeEach(() => {
      rmSync(join(root, feature), { recursive: true })
      commit()
    })

    test.each([
      ["main", []],
      ["main", ["specs/cms.md"]],
      ["main", ["specs/cms/db.md"]],
      ["main", ["specs/001-cms/db.md"]],
      ["cms-app", ["specs/cms.md", "specs/cms/db.md"]],
      ["feature/cms", ["specs/cms/db.md"]],
      ["feature/001-cms", ["specs/001-cms/db.md"]],
      ["prototype/cms", []],
    ])("code on %s passes with the specs %j", (branch, files) => {
      if (branch !== "main") git("switch", "--quiet", "--create", branch)
      write("src/cms.ts", "export {}\n")
      for (const file of files) write(file, "Pages have a title.\n")
      expectPass("--branch")
    })

    test("a gate switches the check on for the same folder", () => {
      write("specs/001-cms/db.md", "Pages have a title.\n")
      expectPass("--branch")
      write("specs/001-cms/GATE.md", "# Gate\n")
      expectFail(["--branch"], "FAIL db.md", "FAIL design.md")
      git("switch", "--quiet", "--create", "feature/001-cms")
      expectFail(["--branch"], "specs/001-cms/ is not on main")
    })

    test("a detached HEAD and a repository without main pass", () => {
      write("src/cms.ts", "export {}\n")
      git("switch", "--quiet", "--detach")
      expectPass("--branch")
      git("switch", "--quiet", "main")
      git("branch", "--move", "trunk")
      expectPass("--branch")
    })
  })
})

test("--branch outside Git passes only without a gate", () => {
  expectFail(["--branch"], "there is no branch main")
  rmSync(join(root, feature), { recursive: true })
  expectPass("--branch")
})
