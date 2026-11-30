import { STEPS, stepIndex, type Step, type StepId } from '../model/steps'

interface StepperProps {
  current: Step
  canGoTo: (step: StepId) => boolean
  onSelect: (step: StepId) => void
}

export function Stepper({ current, canGoTo, onSelect }: StepperProps) {
  const currentIndex = stepIndex(current)

  return (
    <nav aria-label="Reservation progress">
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((step, i) => {
          const isCurrent = step.id === current
          const isDone = i < currentIndex
          const clickable = canGoTo(step.id)
          const content = (
            <>
              <span
                className={`h-1 w-full rounded-full ${isDone || isCurrent ? 'bg-indigo-400' : 'bg-neutral-800'}`}
              />
              <span className="mt-3 flex items-center gap-2 text-left text-xs sm:text-sm">
                <span className={`font-mono ${isCurrent ? 'text-indigo-300' : 'text-neutral-500'}`}>0{i + 1}</span>
                <span className={`hidden sm:inline ${isCurrent ? 'text-white' : 'text-neutral-400'}`}>{step.label}</span>
              </span>
            </>
          )

          return (
            <li key={step.id} aria-current={isCurrent ? 'step' : undefined}>
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onSelect(step.id)}
                  className="flex w-full flex-col rounded-sm hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400"
                  aria-label={`Back to step ${i + 1}: ${step.label}`}
                >
                  {content}
                </button>
              ) : (
                <div className="flex flex-col" aria-label={`Step ${i + 1}: ${step.label}`}>
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
