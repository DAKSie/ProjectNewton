/** Joins class names, skipping falsy values. Lightweight clsx alternative. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/**
 * Stepper increment: a round multiple of `step` (×1, 2, 5, 10, 20, 50…) that
 * crosses the whole range in at most ~40 presses, so 0.01 steps don't need
 * a hundred taps and values stay on the slider's own grid.
 */
export function stepperIncrement(min: number, max: number, step: number): number {
  for (let k = 1; ; k *= 10) {
    for (const m of [1, 2, 5]) {
      if ((max - min) / (step * k * m) <= 40) return step * k * m
    }
  }
}
