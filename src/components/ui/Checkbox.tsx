import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useId } from 'react'

import { cn } from '@/lib/utils'

interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  className?: string
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: CheckboxProps) {
  const id = useId()

  return (
    <label
      htmlFor={id}
      className={cn(
        // One big tile, like the radio options: easy to hit on a phone.
        'group border-line rounded-field bg-surface-raised hover:bg-accent-soft flex min-h-14 cursor-pointer items-center gap-3 border-2 px-3 py-2',
        'has-[:focus-visible]:outline-accent has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
    >
      {/* Real input kept for a11y/forms; visuals drawn by the sibling box. */}
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'border-line flex size-7 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
          checked ? 'bg-accent text-surface' : 'bg-surface-raised',
        )}
      >
        <motion.span
          initial={false}
          animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.15 }}
        >
          <Check className="size-4" strokeWidth={3.5} />
        </motion.span>
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body leading-tight font-bold">{label}</span>
        {description && <span className="text-caption text-ink-muted">{description}</span>}
      </span>
    </label>
  )
}
