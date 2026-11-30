import { describe, expect, it } from 'vitest'
import { booking, cabin, guestDetails, mission, quote } from '../../../test/fixtures'
import {
  buildBookingRequest,
  canGoTo,
  guestFormDefaults,
  initialReserveState,
  reserveReducer,
  resizeGuests,
  type ReserveAction,
  type ReserveState,
} from './reserveReducer'

const run = (...actions: ReserveAction[]) => actions.reduce(reserveReducer, initialReserveState)

const atConfirm = (): ReserveState =>
  run(
    { type: 'selectMission', mission: mission() },
    { type: 'selectCabin', cabin: cabin() },
    { type: 'detailsConfirmed', details: guestDetails(), quote: quote() },
  )

describe('reserveReducer', () => {
  it('starts on the mission step', () => {
    expect(initialReserveState).toMatchObject({ step: 'mission', guestCount: 1, mission: null })
  })

  it('walks forward through all steps', () => {
    let state = run({ type: 'selectMission', mission: mission() })
    expect(state.step).toBe('cabin')

    state = reserveReducer(state, { type: 'selectCabin', cabin: cabin() })
    expect(state.step).toBe('guests')

    state = reserveReducer(state, { type: 'detailsConfirmed', details: guestDetails(), quote: quote() })
    expect(state).toMatchObject({ step: 'confirm', quote: quote() })

    state = reserveReducer(state, { type: 'booked', booking: booking() })
    expect(state).toMatchObject({ step: 'done', booking: booking() })
  })

  describe('selectMission', () => {
    it('keeps the cabin when re-selecting the same mission', () => {
      const state = reserveReducer(atConfirm(), { type: 'selectMission', mission: mission() })
      expect(state.cabin?.id).toBe('panorama-suite')
      expect(state.quote).toBeNull()
    })

    it('clears the cabin when switching to another mission', () => {
      const state = reserveReducer(atConfirm(), { type: 'selectMission', mission: mission({ id: 'selene-01' }) })
      expect(state.cabin).toBeNull()
    })
  })

  describe('setGuestCount', () => {
    it('keeps the cabin while the party still fits', () => {
      const state = reserveReducer(atConfirm(), { type: 'setGuestCount', count: 2 })
      expect(state).toMatchObject({ guestCount: 2, cabin: { id: 'panorama-suite' } })
    })

    it('clears the cabin when the party no longer fits', () => {
      const state = reserveReducer(atConfirm(), { type: 'setGuestCount', count: 3 })
      expect(state).toMatchObject({ guestCount: 3, cabin: null })
    })

    it('never goes below one guest', () => {
      expect(run({ type: 'setGuestCount', count: 0 }).guestCount).toBe(1)
    })
  })

  it('ignores out-of-order actions', () => {
    expect(run({ type: 'selectCabin', cabin: cabin() })).toBe(initialReserveState)
    expect(run({ type: 'detailsConfirmed', details: guestDetails(), quote: quote() })).toBe(initialReserveState)
  })

  it('saves a guest-details draft without changing step', () => {
    const state = run(
      { type: 'selectMission', mission: mission() },
      { type: 'selectCabin', cabin: cabin() },
      { type: 'saveDetails', details: guestDetails() },
    )
    expect(state).toMatchObject({ step: 'guests', details: guestDetails() })
  })

  describe('goTo / canGoTo', () => {
    it('allows going back to earlier steps only', () => {
      const state = atConfirm()
      expect(canGoTo(state, 'mission')).toBe(true)
      expect(canGoTo(state, 'guests')).toBe(true)
      expect(canGoTo(state, 'confirm')).toBe(false)
      expect(reserveReducer(state, { type: 'goTo', step: 'cabin' }).step).toBe('cabin')
    })

    it('does not allow jumping forward', () => {
      const state = run({ type: 'selectMission', mission: mission() })
      expect(reserveReducer(state, { type: 'goTo', step: 'confirm' })).toBe(state)
    })

    it('locks navigation once booked', () => {
      const state = reserveReducer(atConfirm(), { type: 'booked', booking: booking() })
      expect(canGoTo(state, 'mission')).toBe(false)
      expect(reserveReducer(state, { type: 'goTo', step: 'mission' }).step).toBe('done')
    })
  })

  describe('sendBack', () => {
    it('returns to the cabin step with a notice and clears the cabin', () => {
      const state = reserveReducer(atConfirm(), { type: 'sendBack', step: 'cabin', notice: 'Sold out' })
      expect(state).toMatchObject({ step: 'cabin', notice: 'Sold out', cabin: null, quote: null })
      expect(state.mission?.id).toBe('aurora-01')
      expect(state.details).toEqual(guestDetails()) // typed details are kept
    })

    it('returns to the mission step and clears mission + cabin', () => {
      const state = reserveReducer(atConfirm(), { type: 'sendBack', step: 'mission', notice: 'Closed' })
      expect(state).toMatchObject({ step: 'mission', mission: null, cabin: null })
    })

    it('clears the notice once the user moves on', () => {
      let state = reserveReducer(atConfirm(), { type: 'sendBack', step: 'cabin', notice: 'Sold out' })
      state = reserveReducer(state, { type: 'selectCabin', cabin: cabin({ id: 'commander-suite' }) })
      expect(state.notice).toBeNull()
    })
  })

  it('resets to the initial state', () => {
    expect(reserveReducer(atConfirm(), { type: 'reset' })).toEqual(initialReserveState)
  })
})

describe('resizeGuests', () => {
  const ada = guestDetails().guests[0]

  it('pads with empty guests', () => {
    expect(resizeGuests([ada], 3)).toEqual([ada, expect.objectContaining({ firstName: '' }), expect.objectContaining({ firstName: '' })])
  })

  it('trims extra guests', () => {
    expect(resizeGuests([ada, ada], 1)).toEqual([ada])
  })

  it('handles no previous guests', () => {
    expect(resizeGuests(undefined, 2)).toHaveLength(2)
  })
})

describe('guestFormDefaults', () => {
  it('starts empty, sized to the party', () => {
    const defaults = guestFormDefaults({ ...initialReserveState, guestCount: 2 })
    expect(defaults.contact).toEqual({ email: '', phone: '' })
    expect(defaults.guests).toHaveLength(2)
    expect(defaults.specialRequests).toBe('')
  })

  it('reuses previously entered details', () => {
    const defaults = guestFormDefaults({ ...atConfirm(), guestCount: 2 })
    expect(defaults.contact.email).toBe('ada@example.com')
    expect(defaults.guests[0].firstName).toBe('Ada')
    expect(defaults.guests[1].firstName).toBe('')
  })
})

describe('buildBookingRequest', () => {
  it('returns null until all steps are complete', () => {
    expect(buildBookingRequest(run({ type: 'selectMission', mission: mission() }))).toBeNull()
  })

  it('combines the selections into an API request', () => {
    expect(buildBookingRequest(atConfirm())).toEqual({
      missionId: 'aurora-01',
      cabinId: 'panorama-suite',
      ...guestDetails(),
    })
  })
})
