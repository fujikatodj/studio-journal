// Shows what a copy uses and fails unless its database scripts connect to the
// PostgreSQL that its own compose.yaml publishes, and nothing of it is still the
// template's. Connects to nothing. Run it in a new copy before any database
// command (README.md, "Independent copy"); in the template itself it fails.
import "./load-env.ts"
import { spawnSync } from "node:child_process"
import { resolve } from "node:path"
import { env } from "../src/server/env.server.ts"

// What belongs to the template. Fixed, not read from the defaults, and spelled so
// that a search-and-replace of the names in a copy does not change it.
const templateProject = ["app", "template"].join("-")
const template = {
  project: templateProject,
  volume: `${templateProject}_pgdata`,
  port: 55_440,
}

const compose = spawnSync("docker", ["compose", "config", "--format", "json"], {
  cwd: resolve(import.meta.dirname, ".."),
  encoding: "utf8",
})
if (compose.status !== 0) {
  // Its messages can quote a line of `.env`, so they are not passed on.
  console.error(`FAIL docker compose config failed. Its output is not shown, because it can contain
     values from .env. Next: see that "docker compose version" works, then look in
     .env for a quote that is not closed and in compose.yaml for a broken line.
isolation:check FAILED`)
  process.exit(1)
}
// The rest of the output holds the password: read these values only.
const { name, services, volumes } = JSON.parse(compose.stdout)
const [port] = services.postgres.ports
const published = `${port.host_ip}:${port.published}`
const used = `${env.POSTGRES_HOST}:${env.POSTGRES_PORT}`

console.log(`Compose project     ${name}
Volume              ${volumes.pgdata.name}
Compose publishes   ${published}
Scripts connect to  ${used}
DEV_PORT            ${env.DEV_PORT}
PROD_PORT           ${env.PROD_PORT}
DATABASE_NAME       ${env.DATABASE_NAME}
TEST_DATABASE_NAME  ${env.TEST_DATABASE_NAME}`)

const problems = []
if (name === template.project) {
  problems.push("the Compose project is the template's")
}
if (volumes.pgdata.name === template.volume) {
  problems.push("the volume is the template's")
}
// If the container of the copy cannot start because the port is taken, the
// scripts would reach the template's database there.
if (Number(port.published) === template.port) {
  problems.push("the published port is the template's")
}
if (env.POSTGRES_HOST !== "127.0.0.1") {
  problems.push("POSTGRES_HOST must be 127.0.0.1")
}
if (used !== published) {
  problems.push("the scripts would use another PostgreSQL than Compose starts")
}
if (name !== env.COMPOSE_PROJECT_NAME) {
  problems.push("COMPOSE_PROJECT_NAME and compose.yaml disagree")
}
if (env.DATABASE_NAME === env.TEST_DATABASE_NAME) {
  problems.push("TEST_DATABASE_NAME must differ from DATABASE_NAME")
}
for (const problem of problems) console.log(`FAIL ${problem}`)
console.log(`isolation:check ${problems.length ? "FAILED" : "passed"}`)
process.exitCode = problems.length ? 1 : 0
