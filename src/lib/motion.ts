import type { Transition, Variants } from 'framer-motion'

/*
 * Animation system — the Framer Motion mirror of the CSS motion tokens in
 * styles/index.css. Components import these presets instead of declaring
 * ad-hoc animations, which keeps motion feel consistent app-wide.
 */

/** Fluid entrance easing (matches --ease-fluid). */
export const easeFluid = [0.21, 0.47, 0.32, 0.98] as const

/** Snappy micro-interaction spring: drawers, menus, toggles. */
export const springSnappy: Transition = { type: 'spring', damping: 28, stiffness: 320 }

/** Gentle spring for larger surfaces: modals, panels. */
export const springGentle: Transition = { type: 'spring', damping: 26, stiffness: 220 }

/** Standard entrance for content blocks (pair with Reveal or motion.div). */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeFluid } },
}

/** Backdrop fade for modals/drawers. */
export const overlayMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 },
} as const

/** Pop-in for modals and popovers. */
export const scaleInMotion = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96, y: 8 },
  transition: { duration: 0.2, ease: easeFluid },
} as const

/** Small dropdown/tooltip reveal. */
export const popMotion = {
  initial: { opacity: 0, scale: 0.97, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: -4 },
  transition: { duration: 0.15, ease: easeFluid },
} as const

/** Stagger container: set on a parent with fadeUp children. */
export const staggerContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
}
