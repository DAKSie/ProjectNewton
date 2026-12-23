import { Minus, Plus } from 'lucide-react'
import { useId, type CSSProperties } from 'react'

import { cn, stepperIncrement } from '@/lib/utils'

interface SliderProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  /** Unit shown after the value, e.g. "m/s". */
  unit?: string
  /** Custom value formatter; overrides the default `value unit`. */
  formatValue?: (value: number) => string
  disabled?: boolean
  className?: string
}

/**
 * The workhorse control for simulations: a chunky range input plus − / +
 * buttons. Precise dragging is hard for young children, so every value is
 * also reachable by tapping. Track/thumb visuals live in styles/index.css.
 */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit,
  formatValue,
  disabled = false,
  className,
}: SliderProps) {
  const id = useId()
  const fill = ((value - min) / (max - min)) * 100
  const display = formatValue ? formatValue(value) : unit ? `${value} ${unit}` : String(value)
  const decimals = (String(step).split('.')[1] ?? '').length
  const inc = stepperIncrement(min, max, step)
  const nudge = (direction: 1 | -1) => {
    const next = Math.min(max, Math.max(min, value + direction * inc))
    onChange(Number(next.toFixed(decimals)))
  }

  const stepButton =
    'focus-ring border-line bg-surface-raised rounded-field shadow-brutal-sm pressable flex size-12 shrink-0 items-center justify-center border-2 disabled:opacity-40 disabled:shadow-none'

  return (
    <div className={cn('flex flex-col gap-2', disabled && 'opacity-50', className)}>
      {label && (
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-body text-ink font-bold">
            {label}
          </label>
          <output
            htmlFor={id}
            className="text-body bg-highlight text-on-color border-line rounded-field border-2 px-2 font-mono font-bold whitespace-nowrap tabular-nums"
          >
            {display}
          </output>
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={stepButton}
          onClick={() => nudge(-1)}
          disabled={disabled || value <= min}
          aria-label={`Decrease ${label ?? 'value'}`}
        >
          <Minus className="size-5" strokeWidth={3} />
        </button>
        <input
          id={id}
          type="range"
          className="slider"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ '--slider-fill': `${fill}%` } as CSSProperties}
          aria-valuetext={display}
        />
        <button
          type="button"
          className={stepButton}
          onClick={() => nudge(1)}
          disabled={disabled || value >= max}
          aria-label={`Increase ${label ?? 'value'}`}
        >
          <Plus className="size-5" strokeWidth={3} />
        </button>
      </div>
    </div>
  )
}
