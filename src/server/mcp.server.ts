import { McpServer, createMcpHandler } from "@modelcontextprotocol/server"
import { z } from "zod"
import { logFailure } from "./log.server.ts"
import { readStackStatus } from "./stack-check.server.ts"

const stackStatus = z.object({
  databaseTime: z.iso.datetime().describe("Current time of the database, UTC"),
  totalChecks: z.int().min(0).describe("Number of rows in stack_checks"),
})

async function getStackStatus(): Promise<z.infer<typeof stackStatus>> {
  try {
    const { databaseTime, total } = await readStackStatus()
    return { databaseTime: databaseTime.toISOString(), totalChecks: total }
  } catch (error) {
    // The SDK sends the message of a thrown error to the client, and the one
    // from Drizzle contains the SQL.
    logFailure("mcp.stack_status_failed", error)
    throw new Error("The database could not be read")
  }
}

// Called for every request: the endpoint is stateless. Register new tools here,
// and keep pools and caches at module level.
function createServer(): McpServer {
  const server = new McpServer({ name: "studio-journal", version: "1.0.0" })
  server.registerTool(
    "stack_status",
    {
      title: "Stack status",
      description:
        "Returns the database time and the number of stack checks. Changes nothing.",
      outputSchema: stackStatus,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const status = await getStackStatus()
      return {
        content: [{ type: "text", text: JSON.stringify(status) }],
        structuredContent: status,
      }
    }
  )
  return server
}

/**
 * Checks neither token nor `Host` nor `Origin`: a route must call
 * `rejectMcpRequest` first.
 */
export const mcpHandler = createMcpHandler(createServer)
