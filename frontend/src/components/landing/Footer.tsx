import { useEffect, useState } from 'react'

export function Footer() {
  const [apiStatus, setApiStatus] = useState('checking...')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { status: string }) => setApiStatus(data.status))
      .catch(() => setApiStatus('unreachable'))
  }, [])

  return (
    <footer className="border-t border-neutral-800 px-6 py-10 text-center text-sm text-neutral-500">
      Backend: <code className="text-neutral-300">{apiStatus}</code>
    </footer>
  )
}
