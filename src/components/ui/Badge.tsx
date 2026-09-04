import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'outline'

const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-ink/5 text-ink-muted dark:bg-ink/10',
  accent: 'bg-accent-soft text-accent',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  outline: 'border-line text-ink-muted border',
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
        'text-overline inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 uppercase',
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
