import "./scripts/load-env.ts"
import "./scripts/throwaway-secrets.ts"
import { defineConfig, devices } from "@playwright/test"
import { ports } from "./scripts/ports.ts"
import { env } from "./src/server/env.server.ts"

if (env.DATABASE_NAME === env.TEST_DATABASE_NAME) {
  throw new Error("TEST_DATABASE_NAME must differ from DATABASE_NAME")
}

const baseURL = `http://127.0.0.1:${ports.prod}`

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: true,
  // Migrates the test database before the first test.
  globalSetup: "./tests/integration/global-setup.ts",
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // The production build, started as in production. Build it first.
  webServer: {
    command: "pnpm start",
    url: baseURL,
    // Never test a server someone else started: it may run other code or use
    // another database. A taken port is an error.
    reuseExistingServer: false,
    env: {
      DATABASE_NAME: env.TEST_DATABASE_NAME,
      // Whatever `.env` says about a deployment: the test server stays local,
      // and a public origin would reject the test browser.
      HOST: "127.0.0.1",
      BETTER_AUTH_URL: "",
    },
  },
})
