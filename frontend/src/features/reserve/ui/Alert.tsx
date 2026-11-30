import type { ReactNode } from 'react'

type Tone = 'error' | 'info'

const TONES: Record<Tone, string> = {
  error: 'border-red-500/40 bg-red-500/10 text-red-200',
  info: 'border-indigo-400/40 bg-indigo-400/10 text-indigo-100',
}

interface AlertProps {
  tone?: Tone
  title?: string
  children?: ReactNode
  action?: ReactNode
}

export function Alert({ tone = 'error', title, children, action }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-col gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${TONES[tone]}`}
    >
      <div>
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-sm opacity-90">{children}</div>}
      </div>
      {action}
    </div>
  )
}
