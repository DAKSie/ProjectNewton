import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { Icon } from '@/components/ui/Icon'
import { Overlay } from '@/components/ui/Overlay'
import { scaleInMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

type ModalSize = 'sm' | 'md' | 'lg'

const sizes: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
}

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  size?: ModalSize
  footer?: ReactNode
  children: ReactNode
}

/** Centered dialog: portal, Escape/backdrop dismiss, body scroll lock. */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  children,
}: ModalProps) {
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

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <Overlay onClick={onClose} />
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              {...scaleInMotion}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className={cn(
                'bg-surface-raised rounded-card border-line/60 pointer-events-auto w-full border p-6 shadow-2xl shadow-black/20',
                sizes[size],
              )}
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-title">{title}</h2>
                  {description && <p className="text-caption text-ink-muted mt-1">{description}</p>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="focus-ring text-ink-faint hover:text-ink hover:bg-accent-soft -mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
                >
                  <Icon icon={X} />
                </button>
              </div>

              <div className="text-body text-ink-muted">{children}</div>

              {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  )
}
