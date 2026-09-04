import { AnimatePresence, motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { Icon } from '@/components/ui/Icon'
import { popMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface DropdownItem {
  id: string
  label: string
  icon?: LucideIcon
  danger?: boolean
  onSelect: () => void
}

interface DropdownProps {
  /** The trigger element; receives open state for styling. */
  trigger: (open: boolean) => ReactNode
  items: DropdownItem[]
  align?: 'left' | 'right'
  className?: string
}

/** Click-to-open menu with outside-click and Escape dismissal. */
export function Dropdown({ trigger, items, align = 'left', className }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="focus-ring rounded-full"
      >
        {trigger(open)}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            {...popMotion}
            role="menu"
            className={cn(
              'glass rounded-panel absolute z-40 mt-2 min-w-44 origin-top p-1.5 shadow-xl shadow-black/[0.08] dark:shadow-black/40',
              align === 'right' ? 'right-0' : 'left-0',
            )}
          >
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  item.onSelect()
                }}
                className={cn(
                  'rounded-field text-caption flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium transition-colors',
                  item.danger
                    ? 'text-danger hover:bg-danger-soft'
                    : 'text-ink-muted hover:bg-accent-soft hover:text-ink',
                )}
              >
                {item.icon && <Icon icon={item.icon} />}
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
