import { motion } from 'framer-motion'
import { useId } from 'react'

import { cn } from '@/lib/utils'

export interface RadioOption<T extends string> {
  value: T
  label: string
  description?: string
  disabled?: boolean
}

interface RadioGroupProps<T extends string> {
  options: Array<RadioOption<T>>
  value: T | null
  onChange: (value: T) => void
  label?: string
  className?: string
}

export function RadioGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: RadioGroupProps<T>) {
  const name = useId()

  return (
    <fieldset className={cn('flex flex-col gap-2.5', className)}>
      {label && <legend className="overline-label mb-2.5">{label}</legend>}
      {options.map((option) => {
        const selected = value === option.value
        return (
          <label
            key={option.value}
            className={cn(
              'group flex cursor-pointer items-start gap-3',
              option.disabled && 'pointer-events-none opacity-50',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              disabled={option.disabled ?? false}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200',
                'peer-focus-visible:outline-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2',
                selected
                  ? 'border-accent'
                  : 'border-line bg-surface-raised group-hover:border-ink-faint',
              )}
            >
              <motion.span
                initial={false}
                animate={{ scale: selected ? 1 : 0 }}
                transition={{ duration: 0.15 }}
                className="bg-accent size-2.5 rounded-full"
              />
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-body leading-tight font-medium">{option.label}</span>
              {option.description && (
                <span className="text-caption text-ink-muted">{option.description}</span>
              )}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
