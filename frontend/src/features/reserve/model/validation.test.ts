import { describe, expect, it } from 'vitest'
import { guestDetails } from '../../../test/fixtures'
import type { GuestDetails } from '../api/types'
import { ageOn } from './dates'
import { createGuestDetailsSchema, normalizePhone } from './validation'

const LAUNCH = '2027-03-01'
const schema = createGuestDetailsSchema(LAUNCH)

const errorPaths = (values: GuestDetails, s = schema) => {
  const result = s.safeParse(values)
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'))
}

const withGuest = (overrides: Partial<GuestDetails['guests'][number]>) =>
  guestDetails({ guests: [{ ...guestDetails().guests[0], ...overrides }] })

describe('guest details validation', () => {
  it('accepts valid details', () => {
    expect(errorPaths(guestDetails())).toEqual([])
  })

  it('reports every required field when the form is empty', () => {
    const empty: GuestDetails = {
      contact: { email: '', phone: '' },
      guests: [{ firstName: '', lastName: '', dateOfBirth: '', nationality: '' }],
      specialRequests: '',
    }
    expect(errorPaths(empty)).toEqual([
      'contact.email',
      'contact.phone',
      'guests.0.firstName',
      'guests.0.lastName',
      'guests.0.dateOfBirth',
      'guests.0.nationality',
    ])
  })

  it.each([
    ['not-an-email'],
    ['a@b'],
  ])('rejects email %j', (email) => {
    expect(errorPaths(guestDetails({ contact: { email, phone: '+14155550123' } }))).toEqual(['contact.email'])
  })

  it.each([
    ['+1 (415) 555-0123', true],
    ['+44 20 7946 0958', true],
    ['4155550123', false],
    ['+0123456789', false],
    ['+12', false],
  ])('phone %j valid=%s', (phone, valid) => {
    expect(errorPaths(guestDetails({ contact: { email: 'a@b.co', phone } })).length === 0).toBe(valid)
  })

  it('rejects names with digits', () => {
    expect(errorPaths(withGuest({ firstName: 'R2D2' }))).toEqual(['guests.0.firstName'])
  })

  it('accepts names with accents, apostrophes and hyphens', () => {
    expect(errorPaths(withGuest({ lastName: "O'Brien-Šimić" }))).toEqual([])
  })

  it('requires an 18+ guest on launch day (birthday on launch day counts)', () => {
    expect(errorPaths(withGuest({ dateOfBirth: '2009-03-01' }))).toEqual([])
    expect(errorPaths(withGuest({ dateOfBirth: '2009-03-02' }))).toEqual(['guests.0.dateOfBirth'])
  })

  it('skips the age check when the launch date is unknown', () => {
    expect(errorPaths(withGuest({ dateOfBirth: '2015-01-01' }), createGuestDetailsSchema())).toEqual([])
  })

  it('rejects impossible dates', () => {
    expect(errorPaths(withGuest({ dateOfBirth: '1990-02-30' }))).toEqual(['guests.0.dateOfBirth'])
    expect(errorPaths(withGuest({ dateOfBirth: '1850-01-01' }))).toEqual(['guests.0.dateOfBirth'])
  })

  it('requires a nationality', () => {
    expect(errorPaths(withGuest({ nationality: '' }))).toEqual(['guests.0.nationality'])
  })

  it('flags the same guest entered twice', () => {
    const ada = guestDetails().guests[0]
    const details = guestDetails({ guests: [ada, { ...ada, firstName: 'ADA ' }] })
    expect(errorPaths(details)).toEqual(['guests.1.firstName'])
  })

  it('limits special requests to 500 characters', () => {
    expect(errorPaths(guestDetails({ specialRequests: 'x'.repeat(501) }))).toEqual(['specialRequests'])
  })
})

describe('normalizePhone', () => {
  it('strips spaces, dashes, dots and brackets', () => {
    expect(normalizePhone(' +1 (415) 555-01.23 ')).toBe('+14155550123')
  })
})

describe('ageOn', () => {
  it.each([
    ['2009-03-01', '2027-03-01', 18],
    ['2009-03-02', '2027-03-01', 17],
    ['2008-02-29', '2026-02-28', 17],
  ])('born %s, on %s → %i', (dob, on, age) => {
    expect(ageOn(dob, on)).toBe(age)
  })
})
