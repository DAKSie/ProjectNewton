import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

import { springSnappy } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface TabItem {
  id: string
  label: string
  icon?: LucideIcon
  content: ReactNode
}

interface TabsProps {
  items: TabItem[]
  /** Controlled active tab; omit for internal state. */
  value?: string
  onChange?: (id: string) => void
  defaultValue?: string
  className?: string
}

/**
 * Big segmented tabs (icon over label on phones) with a sliding highlight.
 * Equal-width columns keep every trigger a generous touch target.
 */
export function Tabs({ items, value, onChange, defaultValue, className }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.id ?? '')
  const active = value ?? internal
  const layoutId = useId()

  const select = (id: string) => {
    setInternal(id)
    onChange?.(id)
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        className="border-line bg-surface-raised rounded-field grid auto-cols-fr grid-flow-col gap-1 border-2 p-1"
      >
        {items.map((item) => {
          const selected = item.id === active
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${layoutId}-panel-${item.id}`}
              onClick={() => select(item.id)}
              className={cn(
                'focus-ring font-display relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[9px] px-2 py-1 text-sm font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-base',
                selected ? 'text-on-color' : 'text-ink-muted hover:text-ink hover:bg-accent-soft',
              )}
            >
              {selected && (
                <motion.span
                  layoutId={layoutId}
                  transition={springSnappy}
                  className="bg-highlight border-line absolute inset-0 rounded-[9px] border-2"
                />
              )}
              {item.icon && <item.icon className="relative size-5" strokeWidth={2.5} />}
              <span className="relative">{item.label}</span>
            </button>
          )
        })}
      </div>

      {/* All panels stay mounted (hidden) so a half-done quiz survives a tab switch. */}
      {items.map((item) => (
        <div
          key={item.id}
          id={`${layoutId}-panel-${item.id}`}
          role="tabpanel"
          hidden={item.id !== active}
          className="mt-4"
        >
          {item.content}
        </div>
      ))}
    </div>
  )
}
