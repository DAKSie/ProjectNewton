import { describe, expect, it } from 'vitest'

import { BASE_HEX } from '@/features/simulations/catalog/biology/dna-explorer'

import css from './index.css?raw'

/*
 * WCAG contrast guard for the design tokens. Parses the real palettes out of
 * index.css so a token tweak that breaks readability fails CI.
 */

function block(selector: string): Record<string, string> {
  const body = css.match(new RegExp(`^${selector.replace('.', '\\.')} \\{([^}]*)\\}`, 'm'))?.[1]
  if (!body) throw new Error(`no ${selector} block`)
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
  )
}

const theme = Object.fromEntries(
  [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
)

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe.each(['', '.dark'].map((sel) => [sel || ':root', block(sel || ':root')] as const))(
  '%s palette',
  (_, t) => {
    const pairs: Array<[string, string]> = [
      ['ink', 'surface'],
      ['ink', 'surface-raised'],
      ['ink-muted', 'surface'],
      ['ink-muted', 'surface-raised'],
      ['ink-faint', 'surface'],
      ['ink-faint', 'surface-raised'],
      ['accent', 'surface'],
      ['accent', 'surface-raised'],
      ['surface', 'accent'], // text/icons on accent fills
      ['ink', 'accent-soft'],
      ['success', 'surface-raised'],
      ['warning', 'surface-raised'],
      ['danger', 'surface-raised'],
      ['ink', 'success-soft'],
      ['ink', 'warning-soft'],
      ['ink', 'danger-soft'],
    ]
    it.each(pairs)('%s on %s ≥ 4.5:1', (fg, bg) => {
      expect(contrast(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(4.5)
    })

    it('ink border is clearly visible against surfaces (≥ 3:1, non-text)', () => {
      expect(contrast(t.line!, t.surface!)).toBeGreaterThanOrEqual(3)
      expect(contrast(t.line!, t['surface-raised']!)).toBeGreaterThanOrEqual(3)
    })

    it('chart colors are distinguishable from the background (≥ 3:1)', () => {
      for (const c of ['accent', 'chart-2', 'chart-3']) {
        expect(contrast(t[c]!, t['surface-raised']!)).toBeGreaterThanOrEqual(3)
      }
    })
  },
)

describe('fixed fills', () => {
  it.each(['physics', 'chemistry', 'biology', 'earth-science', 'math'])(
    'black content on %s ≥ 7:1',
    (subject) => {
      expect(contrast(theme['on-color']!, theme[subject]!)).toBeGreaterThanOrEqual(7)
    },
  )
  it.each(Object.entries(BASE_HEX))('black letter on the DNA %s button ≥ 4.5:1', (_, color) => {
    expect(contrast('#111111', color)).toBeGreaterThanOrEqual(4.5)
  })
  it('black text on highlight yellow ≥ 7:1', () => {
    expect(contrast('#111111', block(':root').highlight!)).toBeGreaterThanOrEqual(7)
  })
})
