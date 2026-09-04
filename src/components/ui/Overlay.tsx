import { motion } from 'framer-motion'

import { overlayMotion } from '@/lib/motion'

interface OverlayProps {
  onClick?: () => void
}

/** Shared dimmed backdrop for Modal and Drawer — declared once, used by both. */
export function Overlay({ onClick }: OverlayProps) {
  return (
    <motion.div
      {...overlayMotion}
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
      onClick={onClick}
      aria-hidden
    />
  )
}
