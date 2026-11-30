import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { errorMessage, issuesToFieldErrors, stepToRevisit } from './serverErrors'

describe('issuesToFieldErrors', () => {
  it('maps API paths to form field names, keeping the first message per field', () => {
    expect(
      issuesToFieldErrors([
        { path: ['guests', 1, 'dateOfBirth'], message: 'Too young' },
        { path: ['contact', 'email'], message: 'Bad email' },
        { path: ['contact', 'email'], message: 'Second message' },
        { path: [], message: 'Ignored' },
      ]),
    ).toEqual({ 'guests.1.dateOfBirth': 'Too young', 'contact.email': 'Bad email' })
  })
})

describe('stepToRevisit', () => {
  const err = (code: string) => new ApiError(409, code, 'msg')

  it.each([
    ['CABIN_SOLD_OUT', 'cabin'],
    ['CABIN_CAPACITY_EXCEEDED', 'cabin'],
    ['MISSION_NOT_BOOKABLE', 'mission'],
    ['NOT_FOUND', 'mission'],
  ])('%s → back to %s', (code, step) => {
    expect(stepToRevisit(err(code))).toEqual({ step, notice: expect.any(String) })
  })

  it.each([['GUEST_UNDERAGE'], ['VALIDATION_ERROR'], ['NETWORK_ERROR']])('%s stays on the step', (code) => {
    expect(stepToRevisit(err(code))).toBeNull()
  })

  it('ignores non-API errors', () => {
    expect(stepToRevisit(new Error('x'))).toBeNull()
  })
})

describe('errorMessage', () => {
  it('uses the API message, or a generic fallback', () => {
    expect(errorMessage(new ApiError(500, 'X', 'Server said no'))).toBe('Server said no')
    expect(errorMessage(new TypeError('boom'))).toBe('Something went wrong. Please try again.')
  })
})
