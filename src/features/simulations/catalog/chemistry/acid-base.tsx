import testTubeArt from '@/assets/art/test-tube.svg?raw'
import { Droplet, Droplets } from 'lucide-react'

import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Acid Base Simulator — a strong acid / strong base titration. A burette
 * drips base into 25 mL of acid; the pH is computed exactly and the flask
 * color follows the chosen indicator. The graph draws the classic S-curve.
 */

const ACID_VOLUME_L = 0.025 // 25 mL of acid in the flask
const MAX_BASE_ML = 50
const DROP_ML = 0.05 // one burette drop

/** Volume of base (mL) that exactly neutralizes the acid. */
export function equivalenceMl(acidConc: number, baseConc: number): number {
  return (acidConc * ACID_VOLUME_L * 1000) / baseConc
}

function addBase(state: TitrationState, params: TitrationParams, ml: number): TitrationState {
  state.baseAdded = Math.min(state.baseAdded + ml, MAX_BASE_ML)
  state.pH = computePH(params.acidConc, params.baseConc, state.baseAdded)
  state.drops.push({ y: 0, v: 0 })
  return state
}

interface TitrationState {
  baseAdded: number // mL
  pH: number
  drops: Array<{ y: number; v: number }>
  dropTimer: number
}

type TitrationParams = {
  acidConc: number
  baseConc: number
  dripRate: number
  indicator: string
}

const KW = 1e-14

export function computePH(acidConc: number, baseConc: number, baseAddedMl: number): number {
  const molesH = acidConc * ACID_VOLUME_L
  const molesOH = baseConc * (baseAddedMl / 1000)
  const totalVolume = ACID_VOLUME_L + baseAddedMl / 1000
  // Charge balance with water autoionization: [H⁺] − Kw/[H⁺] = excess strong acid.
  // Exact and monotonic through equivalence (pH 7 exactly at equivalence).
  const excess = (molesH - molesOH) / totalVolume
  const h =
    excess >= 0
      ? (excess + Math.sqrt(excess * excess + 4 * KW)) / 2
      : (2 * KW) / (-excess + Math.sqrt(excess * excess + 4 * KW)) // stable form for base excess
  return -Math.log10(h)
}

/** Universal indicator color scale (red → green → violet). */
function universalColor(pH: number): string {
  const clamped = Math.max(0, Math.min(14, pH))
  const hue = 25 + (clamped / 14) * 280 // red → violet through green
  return `oklch(0.72 0.16 ${hue} / 75%)`
}

function indicatorColor(indicator: string, pH: number): string {
  if (indicator === 'phenolphthalein') {
    return pH >= 8.2 ? 'oklch(0.72 0.19 350 / 70%)' : 'oklch(0.9 0.01 260 / 25%)'
  }
  return universalColor(pH)
}

export default defineSimulation<TitrationState, TitrationParams>({
  id: 'acid-base',
  subjectId: 'chemistry',
  title: 'Acid Base Simulator',
  summary:
    'Run a live titration: drip base into acid, watch the indicator change, and catch the pH jump at equivalence.',
  description:
    'A burette drips sodium hydroxide into 25 mL of hydrochloric acid. Watch the indicator shift, follow the live pH, and see why the equivalence point is a cliff, not a slope.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'acidConc',
      label: 'Acid concentration',
      min: 0.01,
      max: 1,
      step: 0.01,
      unit: 'M',
      defaultValue: 0.1,
    },
    {
      kind: 'slider',
      id: 'baseConc',
      label: 'Base concentration',
      min: 0.01,
      max: 1,
      step: 0.01,
      unit: 'M',
      defaultValue: 0.1,
    },
    {
      kind: 'slider',
      id: 'dripRate',
      label: 'Tap (0 = closed)',
      min: 0,
      max: 5,
      step: 0.1,
      unit: 'mL/s',
      defaultValue: 1,
    },
    {
      kind: 'select',
      id: 'indicator',
      label: 'Indicator',
      defaultValue: 'universal',
      options: [
        { value: 'universal', label: 'Universal indicator', description: 'Full rainbow scale' },
        {
          value: 'phenolphthalein',
          label: 'Phenolphthalein',
          description: 'Colorless → pink at pH 8.2',
        },
      ],
    },
  ],
  // New solutions mean a fresh flask; the tap and indicator change live.
  resetOnParamChange: ['acidConc', 'baseConc'],

  init: (params) => ({
    baseAdded: 0,
    pH: computePH(params.acidConc, params.baseConc, 0),
    drops: [],
    dropTimer: 0,
  }),

  step: (state, dt, params) => {
    state.baseAdded = Math.min(state.baseAdded + params.dripRate * dt, MAX_BASE_ML)
    state.pH = computePH(params.acidConc, params.baseConc, state.baseAdded)

    // Cosmetic droplets, spawned in proportion to the drip rate.
    state.dropTimer -= dt
    if (params.dripRate > 0 && state.dropTimer <= 0 && state.baseAdded < MAX_BASE_ML) {
      state.drops.push({ y: 0, v: 0 })
      state.dropTimer = 0.45 / params.dripRate
    }
    for (const drop of state.drops) {
      drop.v += 3.2 * dt
      drop.y += drop.v * dt
    }
    state.drops = state.drops.filter((d) => d.y < 1)
    return state
  },

  isFinished: (state) => state.baseAdded >= MAX_BASE_ML,

  actions: [
    {
      id: 'drop',
      label: '1 drop',
      icon: Droplet,
      run: (s, p) => addBase(s, p, DROP_ML),
    },
    {
      id: 'ml',
      label: '1 mL',
      icon: Droplets,
      run: (s, p) => addBase(s, p, 1),
    },
  ],

  missions: [
    {
      id: 'pink',
      title: 'Turn the flask pink',
      hint: 'Choose phenolphthalein. It is colorless in acid and turns pink once there is extra base.',
      check: (s, p) => p.indicator === 'phenolphthalein' && s.pH >= 8.2,
    },
    {
      id: 'endpoint',
      title: 'Hit the end point: pink with at most 2 extra drops',
      hint: 'Close the tap (0) before the pink point, then add one drop at a time like a real chemist.',
      check: (s, p) =>
        p.indicator === 'phenolphthalein' &&
        p.dripRate === 0 &&
        s.pH >= 8.2 &&
        s.baseAdded - equivalenceMl(p.acidConc, p.baseConc) <= 2 * DROP_ML + 1e-9,
    },
    {
      id: 'strong',
      title: 'Neutralize the strongest acid (1.0 M)',
      hint: '1.0 M acid needs lots of base. Make the base stronger so it fits in the 50 mL burette.',
      check: (s, p) => p.acidConc >= 0.95 && s.pH >= 7,
    },
  ],

  intro: {
    art: testTubeArt,
    hook: 'Turn the flask pink — but not one drop too many!',
    steps: [
      { target: 'param:indicator', text: 'Pick phenolphthalein, the pink-maker.', doIt: true },
      { target: 'action:drop', text: 'Add base one drop at a time.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<TitrationState, TitrationParams>({
    draw(ctx, view, state, params) {
      const line = themeColor('--line')
      const ink = themeColor('--ink')
      const faint = themeColor('--ink-faint')

      const cx = view.width / 2
      const flaskTop = view.height * 0.36
      const flaskBottom = view.height * 0.88
      const neckHalf = Math.min(view.width * 0.045, 26)
      const baseHalf = Math.min(view.width * 0.16, 120)

      // Burette
      const buretteHalf = 7
      const buretteBottom = view.height * 0.2
      ctx.strokeStyle = line
      ctx.lineWidth = 2
      ctx.strokeRect(cx - buretteHalf, 8, buretteHalf * 2, buretteBottom - 8)
      // Base level inside the burette falls as it empties.
      const remaining = 1 - state.baseAdded / MAX_BASE_ML
      ctx.fillStyle = 'oklch(0.6 0.15 255 / 45%)'
      const levelH = (buretteBottom - 12) * remaining
      ctx.fillRect(cx - buretteHalf + 2, buretteBottom - 2 - levelH, buretteHalf * 2 - 4, levelH)

      // Stopcock: green when the tap is open, red when closed.
      ctx.fillStyle = params.dripRate > 0 ? '#2e9e44' : '#e0455b'
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2
      ctx.fillRect(cx - 14, buretteBottom - 6, 28, 8)
      ctx.strokeRect(cx - 14, buretteBottom - 6, 28, 8)
      ctx.fillStyle = faint
      ctx.font = '700 12px Andika, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(params.dripRate > 0 ? 'tap open' : 'tap closed', cx + 20, buretteBottom)

      // Falling drops
      ctx.fillStyle = 'oklch(0.6 0.15 255 / 80%)'
      for (const drop of state.drops) {
        const dy = buretteBottom + drop.y * (flaskBottom - 40 - buretteBottom)
        ctx.beginPath()
        ctx.arc(cx, dy, 3.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // Erlenmeyer flask outline
      ctx.strokeStyle = line
      ctx.beginPath()
      ctx.moveTo(cx - neckHalf, flaskTop)
      ctx.lineTo(cx - neckHalf, flaskTop + 24)
      ctx.lineTo(cx - baseHalf, flaskBottom)
      ctx.lineTo(cx + baseHalf, flaskBottom)
      ctx.lineTo(cx + neckHalf, flaskTop + 24)
      ctx.lineTo(cx + neckHalf, flaskTop)
      ctx.stroke()

      // Solution fill: volume grows slightly as base is added.
      const fillFrac = 0.42 + 0.25 * (state.baseAdded / MAX_BASE_ML)
      const surfaceY = flaskBottom - (flaskBottom - (flaskTop + 24)) * fillFrac
      const slope = (baseHalf - neckHalf) / (flaskBottom - (flaskTop + 24))
      const halfAt = (y: number) => neckHalf + (y - (flaskTop + 24)) * slope
      ctx.fillStyle = indicatorColor(params.indicator, state.pH)
      ctx.beginPath()
      ctx.moveTo(cx - halfAt(surfaceY), surfaceY)
      ctx.lineTo(cx - baseHalf + 1, flaskBottom - 1)
      ctx.lineTo(cx + baseHalf - 1, flaskBottom - 1)
      ctx.lineTo(cx + halfAt(surfaceY), surfaceY)
      ctx.closePath()
      ctx.fill()

      // Readouts
      ctx.fillStyle = ink
      ctx.font = '600 22px Andika, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(`pH ${state.pH.toFixed(2)}`, 20, 34)
      ctx.fillStyle = faint
      ctx.font = '12px Andika, sans-serif'
      ctx.fillText(`base added: ${state.baseAdded.toFixed(1)} mL`, 20, 54)
      const equivalence = equivalenceMl(params.acidConc, params.baseConc)
      if (equivalence <= MAX_BASE_ML) {
        ctx.fillText(`equivalence at ${equivalence.toFixed(1)} mL`, 20, 70)
      }
    },
  }),

  formula: {
    name: 'The pH scale',
    formula: (
      <span>
        pH = −log<sub>10</sub>&thinsp;[H<sub>3</sub>O<sup>+</sup>]
      </span>
    ),
    description:
      'Each pH unit is a factor of ten in hydronium concentration — which is why the curve near equivalence is a cliff: a single drop can move the concentration a thousandfold.',
    variables: [
      { symbol: 'pH', name: 'Acidity (0–14 at 25 °C)' },
      { symbol: <span>[H₃O⁺]</span>, name: 'Hydronium ion concentration', unit: 'mol/L' },
    ],
  },

  explanation: (
    <>
      <p>
        Every drop of base neutralizes some acid: <strong>H₃O⁺ + OH⁻ → 2 H₂O</strong>. Early on,
        excess acid dominates and the pH barely moves.
      </p>
      <p>
        Near the <strong>equivalence point</strong> — where moles of base exactly match moles of
        acid — there is almost nothing left to absorb the next drop, so the pH leaps several units
        almost instantly. That vertical jump is what makes titration a precise measuring technique.
      </p>
      <p>Slow the drip rate near equivalence and watch how much the pH moves per single drop.</p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Lab connection:</strong> ask students where they should slow down their real burette
        — the simulation makes it obvious that precision only matters near equivalence.
      </p>
      <p>
        <strong>Indicator choice:</strong> phenolphthalein turns at pH 8.2, slightly past 7. Why is
        that acceptable for a strong-strong titration? (The jump spans pH 4–10, so any indicator
        inside the jump works.)
      </p>
      <p>
        <strong>Try:</strong> acid 0.5 M vs base 0.1 M — equivalence needs 125 mL, beyond the
        burette. What does the curve look like when you never reach it?
      </p>
    </>
  ),

  quiz: [
    {
      id: 'equivalence',
      prompt: 'At the equivalence point of a strong acid–strong base titration…',
      options: [
        'The solution is always pH 0',
        'Moles of added OH⁻ equal the initial moles of H₃O⁺',
        'The indicator stops working',
        'The acid concentration equals the base concentration',
      ],
      correctIndex: 1,
      explanation:
        'Equivalence is about moles, not concentrations: the base delivered exactly matches the acid present, leaving a neutral (pH 7) solution for a strong-strong pair.',
    },
    {
      id: 'ph-scale',
      prompt: 'A solution at pH 3 compared to one at pH 5 has…',
      options: [
        '100× the hydronium concentration',
        '2× the hydronium concentration',
        'Half the hydronium concentration',
        '3/5 the hydronium concentration',
      ],
      correctIndex: 0,
      explanation: 'The scale is logarithmic: each unit is ×10, so two units is ×100.',
    },
    {
      id: 'steep-jump',
      prompt: 'Why does the pH jump so steeply right at equivalence?',
      options: [
        'The base suddenly becomes stronger',
        'The indicator releases stored ions',
        'With almost no excess acid left, one drop changes [H₃O⁺] by orders of magnitude',
        'Temperature rises sharply',
      ],
      correctIndex: 2,
      explanation:
        'Right at equivalence the solution has nearly nothing to buffer the next drop — tiny additions swing the ion balance, and the log scale amplifies that into several pH units.',
    },
  ],

  graphs: [
    {
      id: 'titration',
      title: 'Titration curve',
      description: 'pH vs. volume of base added — the equivalence cliff.',
      xLabel: 'base added (mL)',
      yLabel: 'pH',
      series: [
        {
          id: 'ph',
          label: 'pH',
          sample: (state) => ({ x: state.baseAdded, y: state.pH }),
        },
      ],
    },
  ],
})
