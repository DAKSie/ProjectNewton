import { Lightbulb, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Card, Icon } from '@/components/ui'
import { cn } from '@/lib/utils'

interface ExplanationPanelProps {
  title?: string
  icon?: LucideIcon
  children: ReactNode
  className?: string
}

/**
 * "What's happening?" panel that accompanies simulations: connects what the
 * student sees on the stage to the underlying concept. Content is free-form;
 * prose spacing is handled here so callers just write paragraphs.
 */
export function ExplanationPanel({
  title = "What's happening?",
  icon = Lightbulb,
  children,
  className,
}: ExplanationPanelProps) {
  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center gap-2.5">
        <span className="bg-accent-soft text-accent flex size-8 items-center justify-center rounded-full">
          <Icon icon={icon} />
        </span>
        <h2 className="text-body font-semibold">{title}</h2>
      </div>
      <div className="text-caption text-ink-muted [&_strong]:text-ink space-y-3 leading-relaxed">
        {children}
      </div>
    </Card>
  )
}
