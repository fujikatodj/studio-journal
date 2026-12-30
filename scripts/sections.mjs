// Reads the sections of a spec and compares them with their template.
// Used by spec-check.mjs; Node built-ins only.

const MARKER = /^not applicable\b/i

/**
 * Splits a file into front matter, the text before the first section, and its
 * `##` and `###` sections. A `###` section is named "Parent > Child".
 */
export function parse(source) {
  const text = source.replace(/\r\n/g, "\n")
  const frontMatter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)
  const meta = {}
  for (const line of frontMatter?.[1].split("\n") ?? []) {
    const [, key, value] = /^(\w+):\s*(.*?)\s*$/.exec(line) ?? []
    if (key) meta[key] = value
  }

  const body = text
    .slice(frontMatter?.[0].length ?? 0)
    .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
  const intro = { name: "", lines: [] }
  const sections = []
  let current = intro
  let parent = ""
  let fence = ""
  for (const line of body.split("\n")) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (mark && !fence) fence = mark
    else if (mark?.startsWith(fence)) fence = ""

    const heading = fence ? null : /^(#{1,3})\s+(.+?)\s*#*$/.exec(line)
    if (!heading) current.lines.push(line)
    else if (heading[1] !== "#") {
      const child = heading[1] === "###"
      if (!child) parent = heading[2]
      const name = child ? `${parent} > ${heading[2]}` : heading[2]
      current = { name, lines: [] }
      sections.push(current)
    }
  }
  return { meta, intro, sections }
}

const sameName = (a, b) => a.name.toLowerCase() === b.name.toLowerCase()

/** One line of plain words, so quoting and line breaks make no difference. */
export const flatten = (lines) =>
  lines
    .map((line) => line.replace(/^\s*>+\s?/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()

/** Nothing, only punctuation, or a word that stands for a missing answer. */
export function isPlaceholder(text) {
  const words = text
    .replace(/<[^<>]*>/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
  return /^(|to ?do|tbd|tba|fixme|wip|n a|na|none|reason)$/i.test(words)
}

/** What is wrong with the content of a section, and what kind of content it is. */
function judge(section, template) {
  const guidance = flatten(template?.lines ?? [])
  let text = flatten(section.lines)
  if (guidance) text = text.replace(guidance, "").trim()

  const paragraphs = section.lines
    .join("\n")
    .split(/\n\s*\n/)
    .map((paragraph) => flatten(paragraph.split("\n")))
    .filter((paragraph) => paragraph && paragraph !== guidance)
  const marked = section.lines.some((line) => MARKER.test(line.trim()))
  if (marked) {
    const reason = /^not applicable:\s*(.*)$/i.exec(text)?.[1]
    if (paragraphs.length > 1 || !MARKER.test(text)) {
      return {
        kind: "marker",
        problem: '"Not applicable" must be the only content',
      }
    }
    return reason === undefined || isPlaceholder(reason)
      ? {
          kind: "marker",
          problem:
            'not applicable without a reason ("Not applicable: <reason>")',
        }
      : { kind: "marker" }
  }
  if (!text) return { kind: "empty", problem: "empty or unchanged guidance" }
  if (isPlaceholder(text)) {
    return {
      kind: "empty",
      problem:
        'only a placeholder; write content or "Not applicable: <reason>"',
    }
  }
  return { kind: "content" }
}

/** Every section of the template must be there and have content. */
export function checkSections(file, template, { optional }) {
  const problems = []
  const original = (section) =>
    template.sections.find((other) => sameName(section, other))
  const intro = judge(file.intro, template.intro)

  if (optional && intro.kind === "marker") {
    if (intro.problem) problems.push(intro.problem)
    for (const section of file.sections) {
      const { kind } = judge(section, original(section))
      if (kind !== "empty") {
        problems.push(
          `section "${section.name}": has content, but the whole spec is marked as not applicable`
        )
      }
    }
    return problems
  }

  const covered = new Set()
  for (const wanted of template.sections) {
    const parent = wanted.name.split(" > ")[0]
    if (parent !== wanted.name && covered.has(parent)) continue
    const found = file.sections.filter((section) => sameName(section, wanted))
    const report = (problem) =>
      problems.push(`section "${wanted.name}": ${problem}`)

    if (found.length === 0) {
      report("missing")
      // Its subsections are missing for the same reason.
      covered.add(wanted.name)
      continue
    }
    if (found.length > 1) report("appears more than once")

    const { kind, problem } = judge(found[0], wanted)
    const children = template.sections.filter((other) =>
      other.name.startsWith(`${wanted.name} > `)
    )
    if (children.length === 0) {
      if (problem) report(problem)
      continue
    }
    // A section with subsections has its content there.
    if (kind !== "marker") continue
    covered.add(wanted.name)
    if (problem) report(problem)
    const filled = file.sections.some(
      (section) =>
        section.name
          .toLowerCase()
          .startsWith(`${wanted.name.toLowerCase()} > `) &&
        judge(section, original(section)).kind !== "empty"
    )
    if (filled) report('"Not applicable" must be the only content')
  }
  return problems
}
