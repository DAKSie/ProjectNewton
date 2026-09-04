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
        'group flex cursor-pointer items-start gap-3',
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
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200',
          'peer-focus-visible:outline-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2',
          checked
            ? 'bg-accent border-accent text-white'
            : 'border-line bg-surface-raised group-hover:border-ink-faint',
        )}
      >
        <motion.span
          initial={false}
          animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.15 }}
        >
          <Check className="size-3.5" strokeWidth={3} />
        </motion.span>
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body leading-tight font-medium">{label}</span>
        {description && <span className="text-caption text-ink-muted">{description}</span>}
      </span>
    </label>
  )
}
