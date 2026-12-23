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
    // Long lists (e.g. 11 molecules) go two-up so the panel stays short on phones.
    <fieldset className={cn('grid gap-2', options.length > 4 && 'grid-cols-2', className)}>
      {label && <legend className="text-body mb-2 font-bold">{label}</legend>}
      {options.map((option) => {
        const selected = value === option.value
        const compact = options.length > 4
        return (
          // Whole option is one big tile: an easy target for small fingers.
          <label
            key={option.value}
            className={cn(
              'border-line rounded-field flex min-h-14 cursor-pointer items-center gap-3 border-2 py-2 transition-colors',
              compact ? 'px-2.5' : 'px-3',
              'has-[:focus-visible]:outline-accent has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2',
              selected
                ? 'bg-highlight text-on-color shadow-brutal-sm'
                : 'bg-surface-raised hover:bg-accent-soft',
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
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'border-line bg-surface-raised size-6 shrink-0 items-center justify-center rounded-full border-2',
                compact ? 'hidden' : 'flex',
              )}
            >
              <motion.span
                initial={false}
                animate={{ scale: selected ? 1 : 0 }}
                transition={{ duration: 0.15 }}
                className="size-3 rounded-full bg-[#111]"
              />
            </span>
            <span className="flex flex-col">
              <span className="text-body leading-tight font-bold">{option.label}</span>
              {option.description && (
                <span className={cn('text-caption', !selected && 'text-ink-muted')}>
                  {option.description}
                </span>
              )}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
