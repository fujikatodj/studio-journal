import { createFileRoute } from "@tanstack/react-router"
import { rejectMcpRequest } from "@/server/mcp-guard.server"
import { mcpHandler } from "@/server/mcp.server"

export const Route = createFileRoute("/api/mcp")({
  server: {
    handlers: {
      // Every method, so that the guard sees all of them. The SDK answers 405
      // to those it does not serve.
      ANY: ({ request }) =>
        rejectMcpRequest(request) ?? mcpHandler.fetch(request),
    },
  },
})
