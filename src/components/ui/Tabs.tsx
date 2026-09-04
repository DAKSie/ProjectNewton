import { motion } from 'framer-motion'
import { useId, useState, type ReactNode } from 'react'

import { springSnappy } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface TabItem {
  id: string
  label: string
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
 * Pill tabs with a shared-layout active indicator that slides between
 * triggers (the Linear/Figma segmented look).
 */
export function Tabs({ items, value, onChange, defaultValue, className }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.id ?? '')
  const active = value ?? internal
  const layoutId = useId()
  const activeItem = items.find((item) => item.id === active)

  const select = (id: string) => {
    setInternal(id)
    onChange?.(id)
  }

  return (
    <div className={className}>
      <div role="tablist" className="glass inline-flex items-center gap-1 rounded-full p-1">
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
                'focus-ring text-caption relative rounded-full px-4 py-1.5 font-medium transition-colors duration-200',
                selected ? 'text-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {selected && (
                <motion.span
                  layoutId={layoutId}
                  transition={springSnappy}
                  className="bg-surface-raised absolute inset-0 rounded-full shadow-sm"
                />
              )}
              <span className="relative">{item.label}</span>
            </button>
          )
        })}
      </div>

      {activeItem && (
        <motion.div
          key={activeItem.id}
          id={`${layoutId}-panel-${activeItem.id}`}
          role="tabpanel"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-4"
        >
          {activeItem.content}
        </motion.div>
      )}
    </div>
  )
}
