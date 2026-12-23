import type { ReactNode } from 'react'

import { Card } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface FormulaVariable {
  symbol: ReactNode
  name: string
  unit?: string
}

interface FormulaCardProps {
  /** Human name of the law/relation, e.g. "Newton's Second Law". */
  name: string
  /**
   * The formula itself. Accepts ReactNode so callers can compose <sub>/<sup>
   * markup without this component needing a math-rendering dependency.
   */
  formula: ReactNode
  description?: string
  variables?: FormulaVariable[]
  className?: string
}

/** Presents an equation with an optional legend of its variables. */
export function FormulaCard({
  name,
  formula,
  description,
  variables,
  className,
}: FormulaCardProps) {
  return (
    <Card className={cn('flex flex-col gap-4', className)}>
      <div>
        <p className="overline-label mb-1">Formula</p>
        <h3 className="text-title">{name}</h3>
      </div>

      <div className="border-line bg-surface rounded-panel flex items-center justify-center border-2 border-dashed px-6 py-7">
        <span className="text-ink font-display text-2xl font-semibold text-balance">{formula}</span>
      </div>

      {description && <p className="text-caption text-ink-muted">{description}</p>}

      {variables && variables.length > 0 && (
        <dl className="border-line grid gap-2 border-t-2 pt-4">
          {variables.map((variable, i) => (
            <div key={i} className="flex items-baseline gap-3">
              <dt className="text-ink bg-accent-soft border-line rounded-field min-w-10 shrink-0 border-2 px-1.5 text-center font-mono text-sm font-bold">
                {variable.symbol}
              </dt>
              <dd className="text-caption text-ink-muted">
                {variable.name}
                {variable.unit && <span className="text-ink-faint"> — {variable.unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  )
}
