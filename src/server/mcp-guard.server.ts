import { createHash, timingSafeEqual } from "node:crypto"
import { appOrigins, getSecrets } from "./env.server.ts"

const appHosts = appOrigins.map((origin) => new URL(origin).host)

const digest = (value: string) => createHash("sha256").update(value).digest()
const expectedToken = digest(getSecrets().MCP_TOKEN)

function hasValidToken(headers: Headers): boolean {
  const match = /^Bearer +(\S+)$/i.exec(headers.get("authorization") ?? "")
  // Digests have the same length, which timingSafeEqual requires, so the length
  // of the token does not leak either.
  return match !== null && timingSafeEqual(digest(match[1]), expectedToken)
}

/** The response for a request that must not reach the MCP server, if any. */
export function rejectMcpRequest({ headers }: Request): Response | undefined {
  // Against DNS rebinding: a page whose domain was pointed at this server sends
  // that domain here.
  const host = headers.get("host")?.toLowerCase()
  if (!host || !appHosts.includes(host)) {
    return new Response("Host not allowed", { status: 403 })
  }
  // Only browsers send an Origin; other MCP clients pass without one.
  const origin = headers.get("origin")
  if (origin !== null && !appOrigins.includes(origin)) {
    return new Response("Origin not allowed", { status: 403 })
  }
  if (!hasValidToken(headers)) {
    return new Response("Unauthorized", {
      status: 401,
      headers: { "www-authenticate": "Bearer" },
    })
  }
}
