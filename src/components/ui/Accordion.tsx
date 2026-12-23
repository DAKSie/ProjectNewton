import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Icon } from '@/components/ui/Icon'
import { easeFluid } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface AccordionItem {
  id: string
  title: ReactNode
  content: ReactNode
}

interface AccordionProps {
  items: AccordionItem[]
  /** Allow multiple panels open at once. */
  multiple?: boolean
  defaultOpen?: string[]
  className?: string
}

export function Accordion({
  items,
  multiple = false,
  defaultOpen = [],
  className,
}: AccordionProps) {
  const [open, setOpen] = useState<string[]>(defaultOpen)

  const toggle = (id: string) => {
    setOpen((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id)
      return multiple ? [...current, id] : [id]
    })
  }

  return (
    <div className={cn('divide-line rounded-card brutal divide-y-2', className)}>
      {items.map((item) => {
        const isOpen = open.includes(item.id)
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="focus-ring text-body hover:bg-accent-soft flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold transition-colors"
            >
              {item.title}
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.25, ease: easeFluid }}
              >
                <Icon icon={ChevronDown} className="text-ink-faint" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: easeFluid }}
                  className="overflow-hidden"
                >
                  <div className="text-caption text-ink-muted px-5 pb-4 leading-relaxed">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
