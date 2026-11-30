import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request } from './client'

const respond = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))

afterEach(() => vi.unstubAllGlobals())

describe('request', () => {
  it('unwraps { data } on success', async () => {
    vi.stubGlobal('fetch', respond(200, { data: [1, 2] }))
    await expect(request('/api/x')).resolves.toEqual([1, 2])
  })

  it('sends JSON bodies', async () => {
    const fetchMock = respond(201, { data: { ok: true } })
    vi.stubGlobal('fetch', fetchMock)
    await request('/api/bookings', { method: 'POST', body: { a: 1 } })
    expect(fetchMock).toHaveBeenCalledWith('/api/bookings', {
      method: 'POST',
      signal: undefined,
      headers: { 'Content-Type': 'application/json' },
      body: '{"a":1}',
    })
  })

  it('turns { error } responses into ApiError with details', async () => {
    vi.stubGlobal(
      'fetch',
      respond(422, {
        error: { code: 'GUEST_UNDERAGE', message: 'Too young', details: [{ path: ['guests', 0], message: 'x' }] },
      }),
    )
    const error = await request('/api/x').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'GUEST_UNDERAGE',
      message: 'Too young',
      details: [{ path: ['guests', 0], message: 'x' }],
    })
  })

  it('handles error responses that are not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Bad gateway', { status: 502 })))
    await expect(request('/api/x')).rejects.toMatchObject({ status: 502, code: 'UNKNOWN_ERROR', details: [] })
  })

  it('reports network failures as NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(request('/api/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
  })

  it('lets aborts propagate untouched', async () => {
    const abort = new DOMException('Aborted', 'AbortError')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abort))
    await expect(request('/api/x')).rejects.toBe(abort)
  })
})
