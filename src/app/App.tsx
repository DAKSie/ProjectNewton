import { RouterProvider } from 'react-router-dom'

import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { router } from '@/app/router'

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}
