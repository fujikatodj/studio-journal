import { createFileRoute } from "@tanstack/react-router"
import { getRequestIP } from "@tanstack/react-start/server"
import { CLIENT_IP_HEADER, auth } from "@/server/auth.server"
import { logFailure } from "@/server/log.server"

async function handleAuthRequest(request: Request): Promise<Response> {
  // Replaces whatever the client sent under this name. The headers are changed
  // in place because the request of the Node server cannot be copied with
  // `new Request(request)`.
  request.headers.delete(CLIENT_IP_HEADER)
  const ip = getRequestIP()
  if (ip) request.headers.set(CLIENT_IP_HEADER, ip)
  try {
    return await auth.handler(request)
  } catch (error) {
    logFailure("auth.request_failed", error)
    return new Response(null, { status: 500 })
  }
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => handleAuthRequest(request),
      POST: ({ request }) => handleAuthRequest(request),
    },
  },
})
