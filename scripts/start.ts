// Starts the Nitro production build on the address and port of this checkout.
import { host, ports } from "./ports.ts"
import { getSecrets } from "../src/server/env.server.ts"

// Stops here, not at the first request, when a secret is missing or invalid.
getSecrets()

// Read at run time by env.server.ts (which port the origins use) and by Better
// Auth; nothing else sets it for the production build.
process.env.NODE_ENV = "production"
process.env.NITRO_HOST = host
process.env.NITRO_PORT = String(ports.prod)
await import(new URL("../.output/server/index.mjs", import.meta.url).href)
