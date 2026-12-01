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

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Scrolls to `el`: smoothly via Lenis when active, otherwise natively.
 * With reduced motion it jumps instead. Lenis only starts without reduced motion, but the
 * setting can change while the page is open, so it is checked on every call.
 */
export function scrollToElement(el: HTMLElement, offset = -24) {
  const reduce = prefersReducedMotion()
  if (lenis) lenis.scrollTo(el, { offset, immediate: reduce })
  else el.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
