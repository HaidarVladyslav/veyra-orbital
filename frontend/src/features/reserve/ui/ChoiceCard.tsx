import type { ReactNode } from 'react'

interface ChoiceCardProps {
  name: string
  value: string
  checked: boolean
  disabled?: boolean
  onChange: (value: string) => void
  children: ReactNode
}

/** A native radio button styled as a selectable card (keyboard & screen-reader friendly). */
export function ChoiceCard({ name, value, checked, disabled, onChange, children }: ChoiceCardProps) {
  return (
    <label
      className={`relative flex h-full flex-col rounded-2xl border p-5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-indigo-400 ${
        disabled
          ? 'cursor-not-allowed border-neutral-900 bg-neutral-950 opacity-50'
          : checked
            ? 'cursor-pointer border-indigo-400 bg-indigo-400/10'
            : 'cursor-pointer border-neutral-800 bg-neutral-900 hover:border-neutral-600'
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      {children}
    </label>
  )
}
