import { describe, expect, it } from 'vitest'

import { stepperIncrement } from '@/lib/utils'

describe('stepperIncrement', () => {
  it('is a round multiple of the step that crosses the range in ≤ 40 presses', () => {
    expect(stepperIncrement(1, 36, 1)).toBe(1) // tap through every element
    expect(stepperIncrement(10, 80, 1)).toBe(2) // launch angle
    expect(stepperIncrement(1.6, 24.8, 0.1)).toBeCloseTo(1) // gravity
    expect(stepperIncrement(0.5, 1.5, 0.01)).toBeCloseTo(0.05) // orbit speed: 1.20 → 1.00 in 4
    expect(stepperIncrement(10, 500, 1)).toBe(20) // temperature
    for (const [min, max, step] of [
      [0, 100, 1],
      [0.01, 1, 0.01],
      [50, 600, 5],
    ] as const) {
      const inc = stepperIncrement(min, max, step)
      expect((max - min) / inc).toBeLessThanOrEqual(40)
      expect(Math.abs(inc / step - Math.round(inc / step))).toBeLessThan(1e-9)
    }
  })
})
