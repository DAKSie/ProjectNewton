import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle, type LucideIcon } from 'lucide-react'
import { createPortal } from 'react-dom'

import { Icon } from '@/components/ui/Icon'
import { springSnappy } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useToastStore, type ToastVariant } from '@/stores/toastStore'

const variantConfig: Record<ToastVariant, { icon: LucideIcon; tint: string }> = {
  info: { icon: Info, tint: 'text-accent' },
  success: { icon: CheckCircle2, tint: 'text-success' },
  warning: { icon: AlertTriangle, tint: 'text-warning' },
  error: { icon: XCircle, tint: 'text-danger' },
}

/** Renders the toast queue. Mounted once in RootLayout. */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const { icon, tint } = variantConfig[t.variant]
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.97 }}
              transition={springSnappy}
              className="glass rounded-panel pointer-events-auto flex items-start gap-3 p-4 shadow-xl shadow-black/[0.08] dark:shadow-black/40"
              role="status"
            >
              <Icon icon={icon} size="md" className={cn('mt-0.5', tint)} />
              <div className="min-w-0 flex-1">
                <p className="text-caption font-semibold">{t.title}</p>
                {t.description && (
                  <p className="text-caption text-ink-muted mt-0.5">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="focus-ring text-ink-faint hover:text-ink rounded-full transition-colors"
              >
                <Icon icon={X} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
