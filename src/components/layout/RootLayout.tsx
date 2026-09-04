import { Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router-dom'

import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { PageLoader, Toaster } from '@/components/ui'

/**
 * Application shell shared by every route: fixed glass navbar, page content
 * (with a Suspense boundary for lazy route chunks), and footer.
 */
export function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      {/* pt offsets the floating fixed navbar */}
      <main className="flex-1 pt-24">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}
