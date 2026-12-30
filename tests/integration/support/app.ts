import { randomUUID } from "node:crypto"
import {
  createStartHandler,
  defineHandlerCallback,
} from "@tanstack/react-start/server"
import startEntry from "@tanstack/react-start/server-entry"
import { appOrigins } from "@/server/env.server"

export const appOrigin = appOrigins[0]

let lastAddress = 0

/** A client address no other request in this file used: a fresh rate limit. */
export function newClientAddress(): string {
  return `192.0.2.${++lastAddress}`
}

interface AuthRequest {
  body?: object
  headers?: Record<string, string>
  /** Stands in for the address of the TCP connection. */
  clientAddress?: string
}

/**
 * Sends a request to `/api/auth/*` through the complete Start request handler
 * in this process: routing, route handler and Better Auth, without a socket.
 */
export async function requestAuth(
  path: string,
  { body, headers, clientAddress = newClientAddress() }: AuthRequest = {}
): Promise<Response> {
  const request = new Request(`${appOrigin}/api/auth${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body && { "content-type": "application/json", origin: appOrigin }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  })
  return startEntry.fetch(Object.assign(request, { ip: clientAddress }))
}

export function newCredentials() {
  return { email: `${randomUUID()}@example.test`, password: randomUUID() }
}

/** The `Cookie` header a browser would send after this response. */
export function cookieFrom(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ")
}

// `{ data: {} }` as the client of TanStack Start serializes it (Seroval).
const EMPTY_INPUT = JSON.stringify({
  t: {
    t: 10,
    i: 0,
    p: { k: ["data"], v: [{ t: 10, i: 1, p: { k: [], v: [] }, o: 0 }] },
    o: 0,
  },
  f: 63,
  m: [],
})

/**
 * Calls a server function over HTTP as the browser does and returns the raw
 * response: what is in it is all a client can see.
 */
export async function fetchServerFn(
  { url, method }: { url: string; method: "GET" | "POST" },
  cookie?: string
): Promise<Response> {
  const isPost = method === "POST"
  return startEntry.fetch(
    new Request(new URL(url, appOrigin), {
      method,
      headers: {
        accept: "application/json",
        origin: appOrigin,
        "sec-fetch-site": "same-origin",
        "x-tsr-serverfn": "true",
        ...(isPost && { "content-type": "application/json" }),
        ...(cookie && { cookie }),
      },
      body: isPost ? EMPTY_INPUT : undefined,
    })
  )
}

/** Everything a response shows its receiver. */
export async function readAll(response: Response): Promise<string> {
  const headers = JSON.stringify([...response.headers])
  return `${response.status} ${response.statusText}\n${headers}\n${await response.text()}`
}

type Outcome<T> = { value: T } | { error: unknown }

/** Calls a server function the way a loader does while a page is rendered. */
export async function callServerFn<T>(
  serverFn: () => Promise<T>,
  cookie?: string
): Promise<{ outcome: Outcome<T>; status: number }> {
  let outcome: Outcome<T> | undefined
  const render = createStartHandler(
    defineHandlerCallback(async () => {
      outcome = await serverFn().then(
        (value) => ({ value }),
        (error: unknown) => ({ error })
      )
      return new Response()
    })
  )
  const { status } = await render(
    new Request(`${appOrigin}/`, { headers: cookie ? { cookie } : {} })
  )
  if (!outcome) throw new Error("The server function was not called")
  return { outcome, status }
}
