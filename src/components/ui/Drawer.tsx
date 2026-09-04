import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { Icon } from '@/components/ui/Icon'
import { Overlay } from '@/components/ui/Overlay'
import { springSnappy } from '@/lib/motion'
import { cn } from '@/lib/utils'

type DrawerSide = 'left' | 'right' | 'bottom'

const panels: Record<DrawerSide, { className: string; hidden: Record<string, string> }> = {
  left: { className: 'inset-y-0 left-0 w-80 max-w-[85vw]', hidden: { x: '-100%' } },
  right: { className: 'inset-y-0 right-0 w-80 max-w-[85vw]', hidden: { x: '100%' } },
  bottom: { className: 'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-card', hidden: { y: '100%' } },
}

interface DrawerProps {
  open: boolean
  onClose: () => void
  side?: DrawerSide
  title?: string
  children: ReactNode
}

/** Edge-anchored sliding panel sharing overlay + dismiss behavior with Modal. */
export function Drawer({ open, onClose, side = 'right', title, children }: DrawerProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  const panel = panels[side]

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <Overlay onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title ?? 'Drawer'}
            initial={panel.hidden}
            animate={{ x: 0, y: 0 }}
            exit={panel.hidden}
            transition={springSnappy}
            className={cn(
              'bg-surface-raised fixed z-50 flex flex-col overflow-y-auto shadow-2xl shadow-black/25',
              panel.className,
            )}
          >
            <div className="border-line/60 sticky top-0 flex items-center justify-between gap-4 border-b bg-inherit px-5 py-4">
              <h2 className="text-title">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="focus-ring text-ink-faint hover:text-ink hover:bg-accent-soft flex size-8 items-center justify-center rounded-full transition-colors"
              >
                <Icon icon={X} />
              </button>
            </div>
            <div className="flex-1 p-5">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  )
}
