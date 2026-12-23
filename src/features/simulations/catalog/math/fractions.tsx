import pizzaArt from '@/assets/art/pizza.svg?raw'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Fractions — one fraction, three linked pictures at once: pizza circles
 * (part of a whole), a bar model (the representation students use most
 * accurately), and a number line (fractions are numbers between the whole
 * numbers). Seeing the same value three ways is the point.
 */

interface FractionState {
  ready: boolean
}

type FractionParams = {
  numerator: number
  denominator: number
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

export function simplest(n: number, d: number): [number, number] {
  const g = gcd(n, d) || 1
  return [n / g, d / g]
}

const CHEESE = '#ffd66b'
const EMPTY = '#fff3d6'

export default defineSimulation<FractionState, FractionParams>({
  id: 'fractions',
  subjectId: 'math',
  title: 'Fraction Pizza',
  summary: 'Slice pizzas, fill bars, and walk the number line to see what fractions really mean.',
  description:
    'The bottom number cuts each whole into equal pieces; the top number says how many pieces you take. Watch the same fraction as pizza, as a bar, and as a point on the number line.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'numerator',
      label: 'Top number (slices taken)',
      min: 0,
      max: 24,
      step: 1,
      defaultValue: 1,
    },
    {
      kind: 'slider',
      id: 'denominator',
      label: 'Bottom number (slices per pizza)',
      min: 1,
      max: 12,
      step: 1,
      defaultValue: 3,
    },
  ],
  resetOnParamChange: false,

  init: () => ({ ready: true }),
  step: (state) => state,

  missions: [
    {
      id: 'half',
      title: 'Make one half — but not with 1/2',
      hint: 'Cut the pizza into 4, 6, or 8 slices and take exactly half of them.',
      check: (_s, p) => p.numerator * 2 === p.denominator && p.denominator !== 2,
    },
    {
      id: 'improper',
      title: 'Make a fraction bigger than one whole pizza',
      hint: 'Take more slices than one pizza has — a second pizza appears!',
      check: (_s, p) => p.numerator > p.denominator,
    },
    {
      id: 'three-quarters',
      title: 'Make three quarters (¾)',
      hint: 'Four slices per pizza, take three. Or try eight slices and take six!',
      check: (_s, p) => p.numerator * 4 === p.denominator * 3,
    },
  ],

  intro: {
    art: pizzaArt,
    hook: 'How much pizza is that?',
    steps: [
      {
        target: 'param:denominator',
        text: 'The bottom number cuts the pizza into equal slices.',
        doIt: true,
      },
      {
        target: 'param:numerator',
        text: 'The top number is how many slices you take.',
        doIt: true,
      },
    ],
  },

  createRenderer: createCanvas2DRenderer<FractionState, FractionParams>({
    draw(ctx, view, _state, p) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const n = p.numerator
      const d = p.denominator
      const value = n / d
      const wholes = Math.max(1, Math.ceil(value))

      // Big fraction on the left
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.font = '700 34px Fredoka, Andika, sans-serif'
      const fx = 36
      ctx.fillText(String(n), fx, 46)
      ctx.fillRect(fx - 20, 54, 40, 4)
      ctx.fillText(String(d), fx, 92)
      const [sn, sd] = simplest(n, d)
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillStyle = muted
      if (sn !== n && n > 0) ctx.fillText(`= ${sn}/${sd}`, fx, 114)
      ctx.fillText(`= ${Number(value.toFixed(3))}`, fx, 132)

      // 1) Pizzas: one circle per whole, slices filled in order
      const areaX = 80
      const r = Math.min(
        (view.width - areaX - 20) / (2 * Math.min(wholes, 3) + 0.6),
        view.height * 0.18,
      )
      const cy = r + 14
      for (let w = 0; w < Math.min(wholes, 3); w++) {
        const cx = areaX + r + w * (2 * r + 14)
        for (let i = 0; i < d; i++) {
          const filled = w * d + i < n
          const a0 = -Math.PI / 2 + (i / d) * Math.PI * 2
          const a1 = -Math.PI / 2 + ((i + 1) / d) * Math.PI * 2
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.arc(cx, cy, r, a0, a1)
          ctx.closePath()
          ctx.fillStyle = filled ? CHEESE : EMPTY
          ctx.fill()
          ctx.strokeStyle = '#b5651d'
          ctx.lineWidth = 2
          ctx.stroke()
          if (filled) {
            // a pepperoni on each slice you have
            const am = (a0 + a1) / 2
            ctx.fillStyle = '#d93a4a'
            ctx.beginPath()
            ctx.arc(
              cx + Math.cos(am) * r * 0.6,
              cy + Math.sin(am) * r * 0.6,
              Math.max(2, r * 0.12),
              0,
              Math.PI * 2,
            )
            ctx.fill()
          }
        }
        ctx.strokeStyle = '#111'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      if (wholes > 3) {
        ctx.fillStyle = muted
        ctx.textAlign = 'left'
        ctx.fillText(`+${wholes - 3} more`, areaX + 3 * (2 * r + 14), cy)
      }

      // 2) Bar model: each whole is one bar split into d equal boxes
      const barX = areaX
      const barW = view.width - barX - 16
      const barH = Math.min(22, view.height * 0.08)
      let by = cy + r + 16
      for (let w = 0; w < Math.min(wholes, 2); w++) {
        for (let i = 0; i < d; i++) {
          ctx.fillStyle = w * d + i < n ? CHEESE : EMPTY
          ctx.fillRect(barX + (barW * i) / d, by, barW / d, barH)
          ctx.strokeStyle = '#111'
          ctx.lineWidth = 2
          ctx.strokeRect(barX + (barW * i) / d, by, barW / d, barH)
        }
        by += barH + 6
      }

      // 3) Number line from 0 to 2, ticks every 1/d, the fraction as a dot
      const ly = Math.min(view.height - 26, by + 26)
      const lx0 = barX
      const lx1 = view.width - 16
      const toX = (v: number) => lx0 + ((lx1 - lx0) * v) / 2
      ctx.strokeStyle = ink
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(lx0, ly)
      ctx.lineTo(lx1, ly)
      ctx.stroke()
      ctx.lineWidth = 1.5
      for (let i = 0; i <= 2 * d; i++) {
        const x = toX(i / d)
        const whole = i % d === 0
        ctx.beginPath()
        ctx.moveTo(x, ly - (whole ? 9 : 5))
        ctx.lineTo(x, ly + (whole ? 9 : 5))
        ctx.stroke()
        if (whole) {
          ctx.fillStyle = ink
          ctx.textAlign = 'center'
          ctx.font = '700 13px Andika, sans-serif'
          ctx.fillText(String(i / d), x, ly + 23)
        }
      }
      const dotX = toX(Math.min(value, 2))
      ctx.fillStyle = '#e0455b'
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(dotX, ly, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    },
  }),

  formula: {
    name: 'Equivalent fractions',
    formula: <span>a/b = (a×k)/(b×k)</span>,
    description:
      'Cut every slice into k smaller slices and you get k times as many slices — but the same amount of pizza. That is why 1/2 = 2/4 = 3/6.',
    variables: [
      { symbol: 'a', name: 'Top number (numerator): slices you take' },
      { symbol: 'b', name: 'Bottom number (denominator): slices per whole' },
    ],
  },

  explanation: (
    <>
      <p>
        A fraction is a number that tells you <strong>part of a whole</strong>. The bottom number
        (denominator) says how many equal pieces the whole is cut into.
      </p>
      <p>
        The top number (numerator) says how many of those pieces you have. 3/4 means “cut into 4,
        take 3”.
      </p>
      <p>
        Fractions are numbers too — they sit <strong>between the whole numbers</strong> on the
        number line. 1/2 is halfway from 0 to 1.
      </p>
      <p>
        If you take more pieces than one whole has, the fraction is bigger than 1 — like 5/4, which
        is one whole pizza and one more slice.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Why three pictures:</strong> research on fraction learning suggests bar models are
        used most accurately and number lines connect fractions to whole-number magnitude; area
        (pizza) models are the most familiar. Linking them helps students move between them.
      </p>
      <p>
        <strong>Ask:</strong> “Which is bigger, 2/3 or 3/5?” Have students make each and compare the
        dots on the number line.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'bigger-denominator',
      prompt: 'Which slice is bigger: 1/3 of a pizza or 1/8 of the same pizza?',
      options: ['1/8', '1/3', 'They are the same', 'You cannot tell'],
      correctIndex: 1,
      explanation: 'Cutting into fewer pieces makes each piece bigger, so 1/3 > 1/8.',
    },
    {
      id: 'equivalent',
      prompt: 'Which fraction is the same as 1/2?',
      options: ['2/3', '3/6', '1/3', '2/5'],
      correctIndex: 1,
      explanation: '3 out of 6 slices is exactly half: 3/6 = 1/2.',
    },
    {
      id: 'improper',
      prompt: 'Where is 5/4 on the number line?',
      options: ['Between 0 and 1', 'Between 1 and 2', 'Exactly at 1', 'Past 2'],
      correctIndex: 1,
      explanation: '5/4 = 1 + 1/4, so it sits a quarter of the way from 1 to 2.',
    },
  ],
})
