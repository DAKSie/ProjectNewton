import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

type CardVariant = 'brutal' | 'solid' | 'outline'
type CardPadding = 'none' | 'sm' | 'md' | 'lg'

const variants: Record<CardVariant, string> = {
  brutal: 'brutal',
  solid: 'bg-surface-raised border-line border-2',
  outline: 'border-line border-2 border-dashed',
}

const paddings: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-card',
  lg: 'p-8',
}

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  padding?: CardPadding
  /** Adds hover lift + shadow; use for clickable/linked cards. */
  interactive?: boolean
}

/**
 * Base surface for the whole design system. Every boxed piece of UI (panels,
 * modals, popovers, domain cards) builds on Card or its styles — the rounded
 * radius, border, and brutal treatment are never re-declared elsewhere.
 */
export function Card({
  variant = 'brutal',
  padding = 'md',
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card relative overflow-hidden',
        variants[variant],
        paddings[padding],
        interactive && 'pressable',
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mb-4 flex items-start justify-between gap-3', className)} {...props} />
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-title', className)} {...props} />
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-caption text-ink-muted', className)} {...props} />
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mt-5 flex items-center gap-3', className)} {...props} />
}
