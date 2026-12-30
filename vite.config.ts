import { defineConfig } from "vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import { nitro } from "nitro/vite"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { ports } from "./scripts/ports.ts"
import { devHost, getSecrets } from "./src/server/env.server.ts"

// The Nitro plugin lets `PORT` override `server.port`, so pin it to the dev port.
process.env.PORT = String(ports.dev)

const config = defineConfig(({ command }) => {
  // Stops the dev server at startup when a secret is missing or invalid. The
  // build needs none: they are read when the server runs.
  if (command === "serve") getSecrets()

  return {
    resolve: { tsconfigPaths: true },
    server: { host: devHost, port: ports.dev, strictPort: true },
    plugins: [
      tailwindcss(),
      tanstackStart({ importProtection: { behavior: "error" } }),
      nitro(),
      viteReact(),
    ],
  }
})

export default config
