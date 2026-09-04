import { motion } from 'framer-motion'

/** Suspense fallback shown while a lazy route chunk loads. */
export function PageLoader() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Loading page"
    >
      <motion.div
        className="border-line border-t-accent size-8 rounded-full border-2"
        animate={{ rotate: 360 }}
        transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  )
}
