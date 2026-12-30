// Runs every check of the template in one go (`pnpm verify`). Independent lanes
// run at the same time, and every lane runs even when another one fails.
import { spawn } from "node:child_process"
import { appendFileSync } from "node:fs"
import { resolve } from "node:path"

const root = resolve(import.meta.dirname, "..")
const logFile = resolve(root, ".verify-log.jsonl")

const startedAt = new Date()
const lanes = []

/**
 * Starts `pnpm run <script>` as the lane `name`, after the lanes in `after` have
 * finished. A lane in `needs` must also have passed.
 */
function lane(name, script, { after = [], needs = [] } = {}) {
  const done = Promise.all([...after, ...needs]).then(async () => {
    const failed = (await Promise.all(needs)).filter((other) => !other.ok)
    if (failed.length) {
      const names = failed.map((other) => other.name).join(", ")
      console.log(`SKIP ${name}: ${names} failed`)
      return { name, ok: false, result: "skipped", durationMs: 0 }
    }
    const start = Date.now()
    const { code, output } = await run(script)
    const durationMs = Date.now() - start
    const ok = code === 0
    console.log(`${ok ? "PASS" : "FAIL"} ${name} (${seconds(durationMs)})`)
    if (!ok) console.log(output)
    return { name, ok, result: ok ? "passed" : "failed", durationMs }
  })
  lanes.push(done)
  return done
}

function run(script) {
  return new Promise((done) => {
    let output = ""
    const child = spawn("pnpm", ["run", script], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    })
    const collect = (chunk) => (output += chunk)
    child.stdout.setEncoding("utf8").on("data", collect)
    child.stderr.setEncoding("utf8").on("data", collect)
    child.on("error", (error) => done({ code: 1, output: error.message }))
    child.on("close", (code) => done({ code, output }))
  })
}

function seconds(ms) {
  return `${(ms / 1000).toFixed(1)}s`
}

lane("spec:check", "spec:check:branch")
lane("lint", "lint")
lane("format", "check")
const serverTests = lane("test:server", "test:server")
lane("test:client", "test:client")
const build = lane("build", "build")
// The build generates the route types. It runs even if the build failed, so
// type errors show up in the same run.
lane("typecheck", "typecheck", { after: [build] })
// E2E would test a stale build, so it needs a passed one. It also writes to the
// test database, where the server tests expect to be the only writer.
lane("test:e2e", "test:e2e:built", { after: [serverTests], needs: [build] })

const results = await Promise.all(lanes)
const durationMs = Date.now() - startedAt.getTime()
const failed = results.filter((result) => !result.ok)

console.log("\nSummary")
for (const { name, result, durationMs } of results) {
  console.log(`  ${name.padEnd(12)} ${result.padEnd(8)} ${seconds(durationMs)}`)
}
console.log(
  `verify ${failed.length ? "FAILED" : "passed"} in ${seconds(durationMs)}`
)

// Ignored by Git; one line per run, so runs can be counted later.
appendFileSync(
  logFile,
  `${JSON.stringify({
    startedAt: startedAt.toISOString(),
    durationMs,
    lanes: Object.fromEntries(
      results.map(({ name, result, durationMs }) => [
        name,
        { result, durationMs },
      ])
    ),
  })}\n`
)
process.exitCode = failed.length ? 1 : 0
