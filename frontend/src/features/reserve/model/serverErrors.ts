import { ApiError } from '../api/client'
import type { FieldIssue } from '../api/types'
import type { StepId } from './steps'

/** Converts API field issues (`['guests', 1, 'dateOfBirth']`) into form field names (`guests.1.dateOfBirth`). */
export function issuesToFieldErrors(issues: FieldIssue[]): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of issues) {
    const name = issue.path.join('.')
    if (name && !(name in errors)) errors[name] = issue.message
  }
  return errors
}

/**
 * Some failures mean an earlier choice is no longer valid (cabin sold out, mission closed).
 * Returns the step the user should go back to, with a message, or null.
 */
export function stepToRevisit(error: unknown): { step: StepId; notice: string } | null {
  if (!(error instanceof ApiError)) return null
  switch (error.code) {
    case 'CABIN_SOLD_OUT':
      return { step: 'cabin', notice: 'That suite has just been fully booked for this departure. Please choose another.' }
    case 'CABIN_CAPACITY_EXCEEDED':
      return { step: 'cabin', notice: 'That suite is too small for your party. Please choose a larger one.' }
    case 'MISSION_NOT_BOOKABLE':
      return { step: 'mission', notice: 'That departure is no longer open for reservation. Please choose another date.' }
    case 'NOT_FOUND':
      return { step: 'mission', notice: 'That departure or suite is no longer available. Please start again.' }
    default:
      return null
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Something went wrong. Please try again.'
}
