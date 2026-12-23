import { Dices } from 'lucide-react'

import dieArt from '@/assets/art/game-die.svg?raw'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Dice & Chance — the law of large numbers, live. Roll one or two fair dice;
 * a bar chart counts each total and is overlaid with the probability
 * prediction (dashed outlines). Few rolls look random; hundreds of rolls
 * settle onto the prediction — and with two dice, 7 wins (6 ways out of 36).
 */

interface DiceState {
  /** counts[total] for totals 1..12. */
  counts: number[]
  rolls: number
  last: number[]
  /** Seconds of tumble animation left. */
  tumble: number
}

type DiceParams = {
  dice: string
  auto: boolean
}

const dieCount = (p: DiceParams) => (p.dice === '1' ? 1 : 2)

/** Probability of each total for n fair dice (n = 1 or 2). */
export function expected(n: number, total: number): number {
  if (n === 1) return total >= 1 && total <= 6 ? 1 / 6 : 0
  return total >= 2 && total <= 12 ? (6 - Math.abs(total - 7)) / 36 : 0
}

function roll(state: DiceState, p: DiceParams, times: number): DiceState {
  const n = dieCount(p)
  for (let i = 0; i < times; i++) {
    const faces = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6))
    const total = faces.reduce((a, b) => a + b, 0)
    state.counts[total] = (state.counts[total] ?? 0) + 1
    state.rolls++
    state.last = faces
  }
  state.tumble = 0.35
  return state
}

/** The total rolled most often so far (first one on ties is not "most"). */
export function leader(s: DiceState): number | null {
  let best = -1
  let total: number | null = null
  for (let t = 1; t <= 12; t++) {
    const c = s.counts[t] ?? 0
    if (c > best) [best, total] = [c, t]
    else if (c === best) total = null
  }
  return total
}

export default defineSimulation<DiceState, DiceParams>({
  id: 'probability',
  subjectId: 'math',
  title: 'Dice & Chance',
  summary: 'Roll the dice hundreds of times and watch luck turn into a pattern.',
  description:
    'One roll is a surprise. A thousand rolls make a shape you can predict. Roll one or two dice and watch the bars grow toward what probability says should happen.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'select',
      id: 'dice',
      label: 'Dice',
      defaultValue: '2',
      options: [
        { value: '1', label: 'One die', description: 'Totals 1 to 6' },
        { value: '2', label: 'Two dice', description: 'Totals 2 to 12' },
      ],
    },
    { kind: 'toggle', id: 'auto', label: 'Keep rolling by itself', defaultValue: false },
  ],
  // Different dice = a fresh count.
  resetOnParamChange: ['dice'],

  init: () => ({ counts: Array(13).fill(0), rolls: 0, last: [], tumble: 0 }),
  step: (state, dt, p) => {
    state.tumble = Math.max(0, state.tumble - dt)
    // Auto: about 20 rolls a second.
    if (p.auto && Math.random() < 20 * dt) roll(state, p, 1)
    return state
  },

  actions: [
    { id: 'roll1', label: 'Roll', icon: Dices, run: (s, p) => roll(s, p, 1) },
    { id: 'roll10', label: '10', icon: Dices, run: (s, p) => roll(s, p, 10) },
    { id: 'roll100', label: '100', icon: Dices, run: (s, p) => roll(s, p, 100) },
  ],

  missions: [
    {
      id: 'hundred',
      title: 'Roll the dice 100 times',
      hint: 'The “100” button is a shortcut!',
      check: (s) => s.rolls >= 100,
    },
    {
      id: 'seven',
      title: 'With two dice, find out which total comes up most',
      hint: 'Keep rolling two dice. One bar in the middle will pull ahead.',
      check: (s, p) => p.dice === '2' && s.rolls >= 100 && leader(s) === 7,
    },
    {
      id: 'law',
      title: 'Roll one die 600+ times: get sixes close to 1 in 6',
      hint: 'Switch to one die and roll lots. The more you roll, the closer you get.',
      check: (s, p) =>
        p.dice === '1' && s.rolls >= 600 && Math.abs((s.counts[6] ?? 0) / s.rolls - 1 / 6) <= 0.02,
    },
  ],

  intro: {
    art: dieArt,
    hook: 'Which total comes up the most?',
    steps: [
      { target: 'action:roll10', text: 'Roll the dice 10 times.', doIt: true },
      {
        target: 'stage',
        text: 'Each bar counts one total. The dashed boxes show what chance predicts.',
      },
    ],
  },

  createRenderer: createCanvas2DRenderer<DiceState, DiceParams>({
    draw(ctx, view, s, p) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const accent = themeColor('--accent')
      const n = dieCount(p)

      // The dice (tumbling for a moment after each roll)
      const dieSize = Math.min(54, view.height * 0.2)
      const faces = s.last.length ? s.last : Array(n).fill(1)
      faces.forEach((face, i) => {
        const x = 14 + i * (dieSize + 12)
        const y = 14
        ctx.save()
        ctx.translate(x + dieSize / 2, y + dieSize / 2)
        ctx.rotate(s.tumble > 0 ? s.tumble * 9 * (i ? -1 : 1) : 0)
        ctx.fillStyle = '#fff'
        ctx.strokeStyle = '#111'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.roundRect(-dieSize / 2, -dieSize / 2, dieSize, dieSize, dieSize * 0.18)
        ctx.fill()
        ctx.stroke()
        const pips: Record<number, Array<[number, number]>> = {
          1: [[0, 0]],
          2: [
            [-1, -1],
            [1, 1],
          ],
          3: [
            [-1, -1],
            [0, 0],
            [1, 1],
          ],
          4: [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ],
          5: [
            [-1, -1],
            [1, -1],
            [0, 0],
            [-1, 1],
            [1, 1],
          ],
          6: [
            [-1, -1],
            [1, -1],
            [-1, 0],
            [1, 0],
            [-1, 1],
            [1, 1],
          ],
        }
        ctx.fillStyle = face === 1 ? '#e0455b' : '#111'
        for (const [px, py] of pips[face] ?? []) {
          ctx.beginPath()
          ctx.arc(px * dieSize * 0.26, py * dieSize * 0.26, dieSize * 0.085, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      })
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 16px Andika, sans-serif'
      const tx = 14 + n * (dieSize + 12) + 4
      ctx.fillText(`${s.rolls} rolls`, tx, 34)
      const lead = leader(s)
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      if (s.rolls > 0) ctx.fillText(lead ? `most common: ${lead}` : 'it’s a tie!', tx, 54)

      // Histogram: rolled share (bars) vs. predicted share (dashed boxes)
      const lo = n === 1 ? 1 : 2
      const hi = n === 1 ? 6 : 12
      const totals = hi - lo + 1
      const chartTop = dieSize + 30
      const chartBottom = view.height - 24
      const chartH = chartBottom - chartTop
      const slot = (view.width - 24) / totals
      const maxShare = n === 1 ? 0.3 : 0.22
      for (let t = lo; t <= hi; t++) {
        const x = 12 + (t - lo) * slot + slot * 0.15
        const w = slot * 0.7
        const share = s.rolls ? (s.counts[t] ?? 0) / s.rolls : 0
        const h = Math.min(1, share / maxShare) * chartH
        ctx.fillStyle = t === lead ? '#ffd23f' : accent
        ctx.fillRect(x, chartBottom - h, w, h)
        ctx.strokeStyle = '#111'
        ctx.lineWidth = 2
        if (h > 0) ctx.strokeRect(x, chartBottom - h, w, h)
        const eh = (expected(n, t) / maxShare) * chartH
        ctx.setLineDash([4, 4])
        ctx.strokeStyle = ink
        ctx.strokeRect(x - 2, chartBottom - eh, w + 4, eh)
        ctx.setLineDash([])
        ctx.fillStyle = ink
        ctx.textAlign = 'center'
        ctx.font = '700 12px Andika, sans-serif'
        ctx.fillText(String(t), x + w / 2, chartBottom + 16)
      }
      ctx.strokeStyle = ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(10, chartBottom)
      ctx.lineTo(view.width - 10, chartBottom)
      ctx.stroke()
    },
  }),

  formula: {
    name: 'Chance of a total',
    formula: <span>P = ways ÷ all outcomes</span>,
    description:
      'Two dice have 6 × 6 = 36 equally likely outcomes. Six of them add to 7 (1+6, 2+5, 3+4, 4+3, 5+2, 6+1), so P(7) = 6/36 = 1/6 — the most of any total.',
    variables: [{ symbol: 'P', name: 'Probability: from 0 (never) to 1 (always)' }],
  },

  explanation: (
    <>
      <p>
        One roll is a surprise — anything can happen. But some totals have{' '}
        <strong>more ways to happen</strong> than others.
      </p>
      <p>
        With two dice there is only one way to get 2 (1 + 1) but six ways to get 7. So over many
        rolls, 7 comes up about six times as often as 2.
      </p>
      <p>
        The more you roll, the closer the bars get to the dashed prediction. That is the{' '}
        <strong>law of large numbers</strong>: luck evens out in the long run.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Sample size:</strong> compare 10, 100, and 1000 rolls. Ask students to predict the
        shape before rolling and to explain why small samples wobble.
      </p>
      <p>
        <strong>Randomness:</strong> rolls use the browser’s random number generator; every run is
        different, which is the point.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'seven',
      prompt: 'With two dice, which total is most likely?',
      options: ['2', '7', '12', 'All are equal'],
      correctIndex: 1,
      explanation: '7 can be made 6 different ways — more than any other total.',
    },
    {
      id: 'die',
      prompt: 'With one fair die, how often should a 6 come up?',
      options: ['Every time', 'About 1 in 6 rolls', 'About 1 in 2', 'Never'],
      correctIndex: 1,
      explanation: 'Each of the 6 faces is equally likely: 1 in 6.',
    },
    {
      id: 'many',
      prompt: 'Why do the bars match the prediction better after many rolls?',
      options: [
        'The dice get tired',
        'Luck evens out over many tries',
        'The computer cheats',
        'Small numbers are wrong',
      ],
      correctIndex: 1,
      explanation: 'With more rolls, random ups and downs cancel out — the law of large numbers.',
    },
  ],
})
