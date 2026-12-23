import { MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'

import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { router } from '@/app/router'

export function App() {
  return (
    // Honor the OS "reduce motion" setting for every Framer animation.
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </MotionConfig>
  )
}
