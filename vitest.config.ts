import "./scripts/load-env.ts"
import "./scripts/throwaway-secrets.ts"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"
import { env } from "./src/server/env.server.ts"

if (env.DATABASE_NAME === env.TEST_DATABASE_NAME) {
  throw new Error("TEST_DATABASE_NAME must differ from DATABASE_NAME")
}

export default defineConfig({
  test: {
    // Off, because the Start compiler registers server functions while it
    // transforms them. From the second run on, a cached module skips that and
    // calling its functions fails with "Invalid server function ID".
    fsModuleCache: false,
    projects: [
      {
        resolve: { tsconfigPaths: true },
        // Compiles server functions and routes as in the app.
        plugins: [tanstackStart({ importProtection: { behavior: "error" } })],
        test: {
          name: "server",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: "tests/integration/global-setup.ts",
          // Server code under test connects to DATABASE_NAME, so point that
          // name at the test database for the test workers.
          env: { DATABASE_NAME: env.TEST_DATABASE_NAME },
        },
      },
      {
        resolve: { tsconfigPaths: true },
        // The page imports `useServerFn` from Start, which only resolves with
        // the Start plugin. The tests mock the server functions themselves, so
        // no server code reaches the browser.
        plugins: [
          tanstackStart({ importProtection: { behavior: "error" } }),
          viteReact(),
        ],
        test: {
          name: "client",
          include: ["tests/client/**/*.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            // No port is set: Vitest takes the next free one, so two checkouts
            // can run at the same time.
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
})
