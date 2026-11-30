import { describe, expect, it } from 'vitest'
import { formatDate, formatDateRange, formatMoney, pluralize } from './format'

describe('format', () => {
  it('formats calendar dates without timezone shifts', () => {
    expect(formatDate('2027-03-01')).toBe('Mar 1, 2027')
    expect(formatDate('2027-12-31')).toBe('Dec 31, 2027')
  })

  it('formats date ranges', () => {
    expect(formatDateRange('2027-03-01', '2027-03-04')).toBe('Mar 1 – Mar 4, 2027')
  })

  it('formats integer cents as currency', () => {
    expect(formatMoney(345_600_00)).toBe('$345,600')
    expect(formatMoney(1_050)).toBe('$10.50')
    expect(formatMoney(0)).toBe('$0')
    expect(formatMoney(100, 'EUR')).toBe('€1')
  })

  it('pluralizes', () => {
    expect(pluralize(1, 'guest')).toBe('1 guest')
    expect(pluralize(3, 'guest')).toBe('3 guests')
    expect(pluralize(2, 'person', 'people')).toBe('2 people')
  })
})
