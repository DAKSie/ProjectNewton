import { PanelLeft } from 'lucide-react'
import type { ReactNode } from 'react'

import { Sidebar } from '@/components/layout/Sidebar'
import type { SubjectId } from '@/features/subjects/types'
import { useUiStore } from '@/stores/uiStore'

interface SidebarShellProps {
  activeSubjectId?: SubjectId | undefined
  children: ReactNode
}

/**
 * Two-column shell (sidebar + content) shared by subject and simulation
 * pages. Owns the mobile "open sidebar" affordance so pages don't have to.
 */
export function SidebarShell({ activeSubjectId, children }: SidebarShellProps) {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)

  return (
    <div className="container-wide flex gap-4">
      <Sidebar activeSubjectId={activeSubjectId} />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={toggleSidebar}
          className="glass text-ink-muted hover:text-ink mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors lg:hidden"
        >
          <PanelLeft className="size-4" />
          Browse subjects
        </button>
        {children}
      </div>
    </div>
  )
}
