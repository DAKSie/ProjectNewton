import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { ControlPanel } from '@/components/lab'
import { SidebarShell } from '@/components/layout/SidebarShell'
import { Icon } from '@/components/ui'
import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'

interface SimulationLayoutProps {
  subject: Subject
  title: string
  description?: string
  /** Rendered beside the title (e.g. a difficulty badge). */
  meta?: ReactNode
  /** Parameter controls rendered inside a ControlPanel (sliders, toggles…). */
  controls?: ReactNode
  /** Resets simulation parameters; surfaces a reset button in the panel. */
  onResetControls?: () => void
  /** Supplementary panels below the stage (GraphCard, ExplanationPanel, QuizPanel…). */
  aside?: ReactNode
  /** The simulation stage itself (canvas, SVG, WebGL…). */
  children: ReactNode
}

/**
 * The shared frame every simulation renders inside: sidebar navigation,
 * breadcrumbs, title block, a large stage area, and an optional controls
 * panel. Simulations only supply their stage, controls, and companion
 * panels — layout, spacing, and responsive behavior are decided once, here.
 */
export function SimulationLayout({
  subject,
  title,
  description,
  meta,
  controls,
  onResetControls,
  aside,
  children,
}: SimulationLayoutProps) {
  return (
    <SidebarShell activeSubjectId={subject.id}>
      <nav
        aria-label="Breadcrumb"
        className="text-caption text-ink-faint mb-4 flex items-center gap-1.5"
      >
        <Link to="/subjects" className="hover:text-ink transition-colors">
          Subjects
        </Link>
        <Icon icon={ChevronRight} size="xs" />
        <Link to={`/subjects/${subject.id}`} className="hover:text-ink transition-colors">
          {subject.name}
        </Link>
        <Icon icon={ChevronRight} size="xs" />
        <span className="text-ink">{title}</span>
      </nav>

      <header className="mb-6">
        <div className="mb-2 flex items-center gap-3">
          <span
            className={cn(
              'rounded-field flex size-9 items-center justify-center bg-gradient-to-br text-white shadow-md',
              subject.gradient,
            )}
          >
            <Icon icon={subject.icon} />
          </span>
          <h1 className="text-title text-2xl">{title}</h1>
          {meta}
        </div>
        {description && <p className="text-caption text-ink-muted max-w-2xl">{description}</p>}
      </header>

      <div className="flex flex-col gap-6 xl:flex-row">
        <div className="min-w-0 flex-1 space-y-6">
          {/* Stage: generous rounded canvas that the simulation fills. */}
          <div className="glass rounded-card min-h-[28rem] overflow-hidden">{children}</div>
          {aside}
        </div>

        {controls && (
          <div className="shrink-0 xl:w-80">
            <ControlPanel {...(onResetControls ? { onReset: onResetControls } : {})}>
              {controls}
            </ControlPanel>
          </div>
        )}
      </div>
    </SidebarShell>
  )
}
