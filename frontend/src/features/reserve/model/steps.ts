export type StepId = 'mission' | 'cabin' | 'guests' | 'confirm'
export type Step = StepId | 'done'

export const STEPS: { id: StepId; label: string }[] = [
  { id: 'mission', label: 'Mission date' },
  { id: 'cabin', label: 'Cabin' },
  { id: 'guests', label: 'Guest details' },
  { id: 'confirm', label: 'Confirmation' },
]

const ORDER: Step[] = ['mission', 'cabin', 'guests', 'confirm', 'done']

export const stepIndex = (step: Step) => ORDER.indexOf(step)
