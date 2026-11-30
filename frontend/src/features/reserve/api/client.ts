import type { FieldIssue } from './types'

/** Base URL of the API. Empty in dev (Vite proxies /api); set VITE_API_URL when deployed separately. */
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** Error codes returned by the backend, plus client-side ones. */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'MISSION_NOT_BOOKABLE'
  | 'CABIN_SOLD_OUT'
  | 'CABIN_CAPACITY_EXCEEDED'
  | 'GUEST_UNDERAGE'
  | 'NETWORK_ERROR'
  | (string & {})

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  /** Field-level problems, e.g. `{ path: ['guests', 0, 'dateOfBirth'], message }`. */
  readonly details: FieldIssue[]

  constructor(status: number, code: ApiErrorCode, message: string, details: FieldIssue[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
}

/** JSON fetch that unwraps `{ data }` and turns `{ error }` responses / network failures into ApiError. */
export async function request<T>(path: string, { method = 'GET', body, signal }: RequestOptions = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your connection and try again.')
  }

  const payload = await res.json().catch(() => null)

  if (!res.ok) {
    const err = payload?.error
    throw new ApiError(
      res.status,
      err?.code ?? 'UNKNOWN_ERROR',
      err?.message ?? `Request failed (${res.status})`,
      Array.isArray(err?.details) ? err.details : [],
    )
  }
  return payload?.data as T
}
