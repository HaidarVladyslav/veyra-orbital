import type { Booking, BookingQuote, BookingRequest, Cabin, Guest, GuestDetails, Mission } from '../api/types'
import { stepIndex, type Step, type StepId } from './steps'

export const DEFAULT_GUEST_COUNT = 1

export interface ReserveState {
  step: Step
  mission: Mission | null
  guestCount: number
  cabin: Cabin | null
  details: GuestDetails | null
  quote: BookingQuote | null
  booking: Booking | null
  /** Message shown after being sent back a step (e.g. the cabin sold out meanwhile). */
  notice: string | null
}

export type ReserveAction =
  | { type: 'selectMission'; mission: Mission }
  | { type: 'setGuestCount'; count: number }
  | { type: 'selectCabin'; cabin: Cabin }
  | { type: 'saveDetails'; details: GuestDetails }
  | { type: 'detailsConfirmed'; details: GuestDetails; quote: BookingQuote }
  | { type: 'booked'; booking: Booking }
  | { type: 'goTo'; step: StepId }
  | { type: 'sendBack'; step: StepId; notice: string }
  | { type: 'reset' }

export const initialReserveState: ReserveState = {
  step: 'mission',
  mission: null,
  guestCount: DEFAULT_GUEST_COUNT,
  cabin: null,
  details: null,
  quote: null,
  booking: null,
  notice: null,
}

/** Steps the user may jump back to: any earlier step, but nothing once booked. */
export function canGoTo(state: ReserveState, step: StepId): boolean {
  return state.step !== 'done' && stepIndex(step) < stepIndex(state.step)
}

export function reserveReducer(state: ReserveState, action: ReserveAction): ReserveState {
  switch (action.type) {
    case 'selectMission': {
      const sameMission = state.mission?.id === action.mission.id
      return {
        ...state,
        step: 'cabin',
        mission: action.mission,
        // Cabin availability and prices are per mission.
        cabin: sameMission ? state.cabin : null,
        quote: null,
        notice: null,
      }
    }

    case 'setGuestCount': {
      const count = Math.max(1, Math.floor(action.count))
      const cabinStillFits = state.cabin !== null && count <= state.cabin.maxGuests
      return { ...state, guestCount: count, cabin: cabinStillFits ? state.cabin : null, quote: null }
    }

    case 'selectCabin':
      if (state.step !== 'cabin' || !state.mission) return state
      return { ...state, step: 'guests', cabin: action.cabin, quote: null, notice: null }

    case 'saveDetails':
      return { ...state, details: action.details }

    case 'detailsConfirmed':
      if (state.step !== 'guests') return state
      return { ...state, step: 'confirm', details: action.details, quote: action.quote, notice: null }

    case 'booked':
      return { ...state, step: 'done', booking: action.booking, notice: null }

    case 'goTo':
      if (!canGoTo(state, action.step)) return state
      return { ...state, step: action.step, notice: null }

    case 'sendBack':
      return {
        ...state,
        step: action.step,
        notice: action.notice,
        quote: null,
        cabin: action.step === 'mission' || action.step === 'cabin' ? null : state.cabin,
        mission: action.step === 'mission' ? null : state.mission,
      }

    case 'reset':
      return initialReserveState
  }
}

export const emptyGuest = (): Guest => ({ firstName: '', lastName: '', dateOfBirth: '', nationality: '' })

/** Keeps already-entered guests and pads/trims to the party size. */
export function resizeGuests(guests: Guest[] | undefined, count: number): Guest[] {
  return Array.from({ length: count }, (_, i) => guests?.[i] ?? emptyGuest())
}

/** Initial values for the guest details form. */
export function guestFormDefaults(state: ReserveState): GuestDetails {
  return {
    contact: state.details?.contact ?? { email: '', phone: '' },
    guests: resizeGuests(state.details?.guests, state.guestCount),
    specialRequests: state.details?.specialRequests ?? '',
  }
}

export function buildBookingRequest(state: ReserveState): BookingRequest | null {
  if (!state.mission || !state.cabin || !state.details) return null
  return { missionId: state.mission.id, cabinId: state.cabin.id, ...state.details }
}
