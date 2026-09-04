import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'

interface ControlPanelProps {
  title?: string
  /** Renders a reset button in the header when provided. */
  onReset?: () => void
  children: ReactNode
  className?: string
}

/**
 * Container for a simulation's parameter controls (Sliders, Checkboxes,
 * RadioGroups…). Owns the panel chrome so every simulation's controls look
 * identical without re-declaring layout.
 */
export function ControlPanel({
  title = 'Controls',
  onReset,
  children,
  className,
}: ControlPanelProps) {
  return (
    <Card className={cn('flex flex-col gap-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="overline-label">{title}</h2>
        {onReset && (
          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            onClick={onReset}
            className="-my-2 -mr-2"
          >
            Reset
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </Card>
  )
}

interface ControlSectionProps {
  label: string
  children: ReactNode
  className?: string
}

/** Labeled group inside a ControlPanel. */
export function ControlSection({ label, children, className }: ControlSectionProps) {
  return (
    <div
      className={cn(
        'border-line/60 flex flex-col gap-4 border-t pt-4 first:border-t-0 first:pt-0',
        className,
      )}
    >
      <p className="overline-label">{label}</p>
      {children}
    </div>
  )
}
