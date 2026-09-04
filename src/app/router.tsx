import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import { RootLayout } from '@/components/layout/RootLayout'

/*
 * Every page is lazy-loaded so each route becomes its own chunk. This matters
 * here more than in a typical app: simulations will eventually ship heavy
 * physics/rendering code, and none of it should weigh down the landing page.
 */
const HomePage = lazy(() => import('@/features/home/pages/HomePage'))
const SubjectsPage = lazy(() => import('@/features/subjects/pages/SubjectsPage'))
const SubjectDetailPage = lazy(() => import('@/features/subjects/pages/SubjectDetailPage'))
const SimulationPage = lazy(() => import('@/features/simulations/pages/SimulationPage'))
const DesignSystemPage = lazy(() => import('@/features/design-system/pages/DesignSystemPage'))
const NotFoundPage = lazy(() => import('@/app/NotFoundPage'))

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'subjects', element: <SubjectsPage /> },
      { path: 'subjects/:subjectId', element: <SubjectDetailPage /> },
      { path: 'subjects/:subjectId/simulations/:simulationId', element: <SimulationPage /> },
      { path: 'design-system', element: <DesignSystemPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
