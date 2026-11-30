import { vi } from 'vitest'

export interface FakeRequest {
  method: string
  path: string
  query: URLSearchParams
  body: unknown
}

type Reply = { status?: number; body: unknown }
type Route = Reply | ((req: FakeRequest) => Reply | Promise<Reply>)

/**
 * Stubs global fetch with a tiny router keyed by "METHOD /path" (path params as `:name`).
 * Returns the mock so tests can inspect calls and swap routes.
 */
export function fakeApi(routes: Record<string, Route>) {
  const table = { ...routes }
  const requests: FakeRequest[] = []

  const match = (method: string, path: string) =>
    Object.entries(table).find(([key]) => {
      const [m, pattern] = key.split(' ')
      const re = new RegExp(`^${pattern.replace(/:[^/]+/g, '[^/]+')}$`)
      return m === method && re.test(path)
    })?.[1]

  const fetchMock = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://localhost')
    const req: FakeRequest = {
      method: init.method ?? 'GET',
      path: url.pathname,
      query: url.searchParams,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    }
    requests.push(req)
    const route = match(req.method, req.path)
    if (!route) throw new Error(`fakeApi: no route for ${req.method} ${req.path}`)
    const reply = typeof route === 'function' ? await route(req) : route
    return new Response(JSON.stringify(reply.body), {
      status: reply.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })

  vi.stubGlobal('fetch', fetchMock)

  return {
    requests,
    /** Requests matching "METHOD /path" (exact path). */
    calls: (key: string) => requests.filter((r) => `${r.method} ${r.path}` === key),
    set: (key: string, route: Route) => {
      table[key] = route
    },
  }
}

export const ok = (data: unknown, status = 200): Reply => ({ status, body: { data } })
export const fail = (status: number, code: string, message = code, details?: unknown[]): Reply => ({
  status,
  body: { error: { code, message, ...(details && { details }) } },
})
