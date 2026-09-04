import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { getSimulationsBySubject } from '@/features/simulations/registry'
import { subjects } from '@/features/subjects/data/subjects'
import type { SubjectId } from '@/features/subjects/types'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/uiStore'

interface SidebarProps {
  /** Subject whose simulations should be expanded in the nav. */
  activeSubjectId?: SubjectId | undefined
}

function SidebarNav({ activeSubjectId }: SidebarProps) {
  const closeSidebar = () => useUiStore.getState().setSidebarOpen(false)

  return (
    <nav className="space-y-1" aria-label="Subjects">
      <p className="overline-label mb-3 px-3">Subjects</p>
      {subjects.map((subject) => {
        const sims = getSimulationsBySubject(subject.id)
        const isActive = subject.id === activeSubjectId
        return (
          <div key={subject.id}>
            <NavLink
              to={`/subjects/${subject.id}`}
              onClick={closeSidebar}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200',
                isActive
                  ? 'bg-accent-soft text-ink font-medium'
                  : 'text-ink-muted hover:bg-accent-soft/50 hover:text-ink',
              )}
            >
              <subject.icon className={cn('size-4 shrink-0', subject.iconTint)} />
              {subject.name}
            </NavLink>

            {/* Simulations of the active subject nest under it, docs-style. */}
            {isActive && sims.length > 0 && (
              <ul className="border-line mt-1 ml-5 space-y-0.5 border-l pl-3">
                {sims.map((sim) => (
                  <li key={sim.id}>
                    <NavLink
                      to={`/subjects/${subject.id}/simulations/${sim.id}`}
                      onClick={closeSidebar}
                      className={({ isActive: simActive }) =>
                        cn(
                          'block rounded-lg px-3 py-1.5 text-sm transition-colors',
                          simActive
                            ? 'text-ink font-medium'
                            : 'text-ink-faint hover:text-ink-muted',
                        )
                      }
                    >
                      {sim.title}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </nav>
  )
}

/**
 * Subject/simulation navigation. Static column on desktop; off-canvas drawer
 * on mobile, driven by the shared UI store so any component (e.g. the layout
 * header) can open it.
 */
export function Sidebar({ activeSubjectId }: SidebarProps) {
  const open = useUiStore((s) => s.sidebarOpen)
  const setOpen = useUiStore((s) => s.setSidebarOpen)

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-24 hidden h-[calc(100dvh-8rem)] w-64 shrink-0 overflow-y-auto pr-6 lg:block">
        <SidebarNav activeSubjectId={activeSubjectId} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Close sidebar"
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="bg-surface-raised fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto p-4 shadow-2xl lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            >
              <div className="mb-4 flex items-center justify-between px-3">
                <span className="text-sm font-semibold">Browse</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close sidebar"
                  className="text-ink-muted hover:text-ink"
                >
                  <X className="size-5" />
                </button>
              </div>
              <SidebarNav activeSubjectId={activeSubjectId} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
