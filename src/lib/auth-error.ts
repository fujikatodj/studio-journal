const UNAUTHENTICATED = "UNAUTHENTICATED"

/** Thrown by `authMiddleware` when a call has no valid session. */
export class UnauthenticatedError extends Error {
  override readonly name = "UnauthenticatedError"
  readonly status = 401

  constructor() {
    super(UNAUTHENTICATED)
  }
}

/**
 * Use this instead of `instanceof`, on the client and on the server: TanStack
 * Start sends only the message of an error to the client, not its class.
 */
export function isUnauthenticatedError(error: unknown): boolean {
  return error instanceof Error && error.message === UNAUTHENTICATED
}
