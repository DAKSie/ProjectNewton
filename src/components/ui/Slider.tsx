import { useId, type CSSProperties } from 'react'

import { cn } from '@/lib/utils'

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
 * The workhorse control for simulations. Track/thumb visuals live in
 * styles/index.css (.slider); the filled portion is communicated through the
 * --slider-fill custom property (an inline style by necessity — it is the
 * only way to feed a dynamic percentage into CSS).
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

  return (
    <div className={cn('flex flex-col gap-2', disabled && 'opacity-50', className)}>
      {label && (
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-caption text-ink font-medium">
            {label}
          </label>
          <output htmlFor={id} className="text-caption text-ink-muted font-mono tabular-nums">
            {display}
          </output>
        </div>
      )}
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
    </div>
  )
}
