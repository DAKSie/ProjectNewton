import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

import { easeFluid } from '@/lib/motion'

interface RevealProps {
  children: ReactNode
  delay?: number
  className?: string
}

/**
 * Fade-and-rise entrance used across landing sections. Centralized so the
 * motion signature stays consistent and respects prefers-reduced-motion.
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.35, delay, ease: easeFluid }}
    >
      {children}
    </motion.div>
  )
}
