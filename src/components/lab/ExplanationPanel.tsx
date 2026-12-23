import { ArrowLeft, ArrowRight, Lightbulb, type LucideIcon } from 'lucide-react'
import {
  Children,
  Fragment,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'

import { Button, Card, Icon } from '@/components/ui'
import { cn } from '@/lib/utils'

interface ExplanationPanelProps {
  title?: string
  icon?: LucideIcon
  /**
   * Show one paragraph at a time as "fact cards" with Next/Back. Kids skip
   * long blocks of text; one short card at a time gets read.
   */
  stepped?: boolean
  children: ReactNode
  className?: string
}

/** Top-level paragraphs, unwrapping the <>…</> fragment content usually comes in. */
function paragraphs(node: ReactNode): ReactNode[] {
  const items = Children.toArray(node)
  const only = items[0]
  if (items.length === 1 && isValidElement(only) && only.type === Fragment) {
    return Children.toArray((only as ReactElement<{ children?: ReactNode }>).props.children)
  }
  return items
}

/**
 * "What's happening?" panel that accompanies simulations: connects what the
 * student sees on the stage to the underlying concept.
 */
export function ExplanationPanel({
  title = "What's happening?",
  icon = Lightbulb,
  stepped = false,
  children,
  className,
}: ExplanationPanelProps) {
  const cards = paragraphs(children)
  const [index, setIndex] = useState(0)
  const showSteps = stepped && cards.length > 1
  const last = cards.length - 1

  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center gap-2.5">
        <span className="border-line bg-highlight text-on-color rounded-field flex size-10 items-center justify-center border-2">
          <Icon icon={icon} size="md" />
        </span>
        <h2 className="text-title flex-1">{title}</h2>
        {showSteps && (
          <span className="text-caption text-ink-muted font-mono font-bold">
            {index + 1}/{cards.length}
          </span>
        )}
      </div>
      <div
        className="text-body text-ink-muted [&_strong]:text-ink [&_strong]:bg-highlight/40 space-y-3 [&_strong]:font-bold"
        aria-live={showSteps ? 'polite' : undefined}
      >
        {showSteps ? cards[index] : children}
      </div>
      {showSteps && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={() => setIndex((i) => i - 1)}
            disabled={index === 0}
          >
            Back
          </Button>
          <div className="flex gap-1.5" aria-hidden>
            {cards.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'border-line size-3 rounded-full border-2',
                  i === index ? 'bg-ink' : 'bg-surface-raised',
                )}
              />
            ))}
          </div>
          <Button size="sm" onClick={() => setIndex((i) => i + 1)} disabled={index === last}>
            Next fact
            <ArrowRight className="size-4" strokeWidth={2.5} />
          </Button>
        </div>
      )}
    </Card>
  )
}
