import type { LucideIcon } from 'lucide-react'
import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const base =
  'focus-ring rounded-field font-display inline-flex shrink-0 items-center justify-center gap-2 font-semibold select-none disabled:pointer-events-none disabled:opacity-50'

/* Filled variants are pressable boxes; ghost stays flat for dense toolbars. */
const variants: Record<ButtonVariant, string> = {
  primary: 'border-line bg-highlight text-on-color shadow-brutal pressable border-2',
  secondary: 'border-line bg-surface-raised text-ink shadow-brutal pressable border-2',
  ghost:
    'text-ink border-2 border-transparent transition-colors hover:border-line hover:bg-accent-soft',
  danger: 'border-line bg-danger text-surface shadow-brutal pressable border-2',
}

/* Kid-sized: 48px is the floor for anything tappable, primary actions get 56–64px. */
const sizes: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 text-caption',
  md: 'h-12 px-5 text-body',
  lg: 'h-16 px-8 text-xl',
  icon: 'size-12',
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
