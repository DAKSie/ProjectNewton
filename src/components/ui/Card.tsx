import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

type CardVariant = 'glass' | 'solid' | 'outline'
type CardPadding = 'none' | 'sm' | 'md' | 'lg'

const variants: Record<CardVariant, string> = {
  glass: 'glass',
  solid: 'bg-surface-raised border-line/60 border shadow-sm',
  outline: 'border-line border',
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
 * radius, border, and glass treatment are never re-declared elsewhere.
 */
export function Card({
  variant = 'glass',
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
        interactive &&
          'transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/[0.06] dark:hover:shadow-black/30',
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

interface CardGlowProps {
  /** Tailwind gradient fragment, e.g. "from-violet-500 to-indigo-500". */
  gradient: string
  className?: string
  children?: ReactNode
}

/** Decorative corner glow used by subject/simulation cards. */
export function CardGlow({ gradient, className }: CardGlowProps) {
  return (
    <div
      aria-hidden
      className={cn(
        'absolute -top-16 -right-16 size-40 rounded-full bg-gradient-to-br opacity-[0.13] blur-3xl transition-all duration-500 group-hover:scale-150 group-hover:opacity-25',
        gradient,
        className,
      )}
    />
  )
}
