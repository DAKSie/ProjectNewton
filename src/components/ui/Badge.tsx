import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'outline'

/* Soft fills always carry ink text — the fill, not the text, carries the meaning. */
const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-surface text-ink',
  accent: 'bg-accent-soft text-ink',
  success: 'bg-success-soft text-ink',
  warning: 'bg-warning-soft text-ink',
  danger: 'bg-danger-soft text-ink',
  outline: 'bg-surface-raised text-ink',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  /** Shows a small status dot before the label. */
  dot?: boolean
}

export function Badge({
  variant = 'neutral',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'text-overline border-line inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 whitespace-nowrap uppercase',
        variants[variant],
        className,
      )}
      {...props}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  )
}
