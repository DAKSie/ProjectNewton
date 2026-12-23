import type { LucideIcon } from 'lucide-react'
import { useId, type InputHTMLAttributes } from 'react'

import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  icon?: LucideIcon
}

export function Input({ label, hint, error, icon, className, id, ...props }: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-caption text-ink font-bold">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="text-ink-faint pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2">
            <Icon icon={icon} />
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'border-line bg-surface-raised rounded-field text-body placeholder:text-ink-faint focus:shadow-brutal-sm h-12 w-full border-2 px-4 transition-shadow outline-none',
            'focus:border-accent/50 focus:ring-accent/20 focus:ring-4',
            icon && 'pl-10',
            error && 'border-danger/60 focus:border-danger/60 focus:ring-danger/15',
          )}
          {...props}
        />
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="text-caption text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${inputId}-hint`} className="text-caption text-ink-faint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
