/**
 * What a caller learns about a failure inside the server. TanStack Start sends
 * the message of an error to the client, so it must not name a cause.
 */
export class InternalError extends Error {
  override readonly name = "InternalError"
  readonly status = 500

  constructor() {
    super("INTERNAL_ERROR")
  }
}
