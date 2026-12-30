import { setResponseStatus } from "@tanstack/react-start/server"
import { InternalError } from "@/lib/internal-error"
import { logFailure } from "./log.server"

/**
 * Runs database or other infrastructure work of a server function. If it fails,
 * the log gets `event` without details and the caller an InternalError with
 * status 500. Errors meant for the caller must be thrown outside of it.
 */
export async function withInfrastructure<T>(
  event: string,
  work: () => Promise<T>
): Promise<T> {
  try {
    return await work()
  } catch (error) {
    logFailure(event, error)
    setResponseStatus(500)
    throw new InternalError()
  }
}
