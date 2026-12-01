/* ============================================================
   Shared Motion Presets
   Restrained, fast, GPU-only reveals with consistent easing.
   ============================================================ */

export const EASE_OUT = [0.23, 1, 0.32, 1]
export const EASE_DRAWER = [0.32, 0.72, 0, 1]
export const VIEWPORT_ONCE = { once: true, margin: '-40px' }

export function revealUp(delay = 0) {
  return {
    initial: { opacity: 0, y: 12 },
    whileInView: { opacity: 1, y: 0 },
    viewport: VIEWPORT_ONCE,
    transition: {
      duration: 0.32,
      delay: Math.min(delay, 0.18),
      ease: EASE_OUT,
    },
  }
}

export function staggerDelay(index, step = 0.035, max = 0.18) {
  return Math.min(index * step, max)
}
