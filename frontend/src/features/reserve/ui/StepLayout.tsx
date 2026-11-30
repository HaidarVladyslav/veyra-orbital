import type { ReactNode } from 'react'

export function StepHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <header className="mb-8">
      {/* Focused programmatically when the step changes, so screen readers announce it. */}
      <h3 data-step-heading tabIndex={-1} className="font-display text-2xl font-semibold focus:outline-none sm:text-3xl">
        {title}
      </h3>
      {description && <p className="mt-2 text-neutral-400">{description}</p>}
    </header>
  )
}

export function StepActions({ children }: { children: ReactNode }) {
  return (
    <div className="mt-10 flex flex-col-reverse gap-3 border-t border-neutral-800 pt-6 sm:flex-row sm:justify-between">
      {children}
    </div>
  )
}
