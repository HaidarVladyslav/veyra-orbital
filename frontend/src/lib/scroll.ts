import type Lenis from 'lenis'

// Shared handle to the Lenis instance so any component can pause/resume scrolling.
// Lock state is remembered, so locking before Lenis is created still applies once it is.
let lenis: Lenis | null = null
let locked = false

export function registerLenis(instance: Lenis | null) {
  lenis = instance
  if (lenis && locked) lenis.stop()
}

export function setScrollLocked(value: boolean) {
  locked = value
  document.documentElement.style.overflow = value ? 'hidden' : ''
  if (value) lenis?.stop()
  else lenis?.start()
}

/** Smoothly scrolls to `el` via Lenis when active, otherwise natively. */
export function scrollToElement(el: HTMLElement, offset = -24) {
  if (lenis) lenis.scrollTo(el, { offset })
  else el.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
}
