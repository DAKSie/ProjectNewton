import type { LucideIcon } from 'lucide-react'
import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const base =
  'focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-surface shadow-lg shadow-ink/10 hover:opacity-90 dark:shadow-black/30',
  secondary: 'glass text-ink hover:bg-surface-raised',
  ghost: 'text-ink-muted hover:bg-accent-soft hover:text-ink',
  danger: 'bg-danger text-white shadow-lg shadow-danger/20 hover:opacity-90',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-caption',
  md: 'h-11 px-6 text-caption',
  lg: 'h-12 px-7 text-body',
  icon: 'size-10',
}

function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(base, variants[variant], sizes[size], className)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Leading icon, sized automatically. */
  icon?: LucideIcon
  /** Shows a spinner and disables interaction. */
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Icon icon={Loader2} className="animate-spin" /> : icon && <Icon icon={icon} />}
      {children}
    </button>
  )
}

interface LinkButtonProps {
  to: string
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  className?: string
  children: ReactNode
}

/** Router link styled identically to Button, for navigation CTAs. */
export function LinkButton({
  to,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
}: LinkButtonProps) {
  return (
    <Link to={to} className={buttonClasses(variant, size, className)}>
      {icon && <Icon icon={icon} />}
      {children}
    </Link>
  )
}
