import chartArt from '@/assets/art/chart-increasing.svg?raw'
import targetArt from '@/assets/art/bullseye.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Graphing Lines — y = m·x + b on a coordinate grid. The slope shows up as
 * a rise/run staircase drawn on the line, the intercept as the point where
 * it crosses the y-axis, and a runner walks the line so x and y can be read
 * changing together. Steer the line through the target.
 */

export const TARGET = { x: 2, y: 5 }
const SPAN = 6 // grid runs −6..6 on both axes

interface LineState {
  /** Where the runner is along x. */
  x: number
}

type LineParams = {
  slope: number
  intercept: number
}

export const lineY = (p: LineParams, x: number) => p.slope * x + p.intercept

export default defineSimulation<LineState, LineParams>({
  id: 'graphing',
  subjectId: 'math',
  title: 'Graphing Lines',
  summary: 'Tip and slide a line on a grid until it hits the target — and learn y = mx + b.',
  description:
    'Every straight line has a slope (how steep) and an intercept (where it crosses the y-axis). Change them, watch the staircase of rise and run, and steer the line onto the target.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'slope',
      label: 'Slope (m)',
      min: -3,
      max: 3,
      step: 0.5,
      defaultValue: 1,
    },
    {
      kind: 'slider',
      id: 'intercept',
      label: 'Intercept (b)',
      min: -5,
      max: 5,
      step: 1,
      defaultValue: 0,
    },
  ],
  resetOnParamChange: false,

  init: () => ({ x: -SPAN }),
  // The runner walks left to right along the line, then starts again.
  step: (state, dt) => ({ x: state.x + 2 * dt > SPAN ? -SPAN : state.x + 2 * dt }),

  missions: [
    {
      id: 'target',
      title: 'Make the line hit the target at (2, 5)',
      hint: 'At x = 2 the line must be at y = 5. Try a steeper slope, or slide it up.',
      check: (_s, p) => Math.abs(lineY(p, TARGET.x) - TARGET.y) < 1e-9,
    },
    {
      id: 'downhill',
      title: 'Make a line that goes downhill',
      hint: 'A negative slope makes the line fall as you go right.',
      check: (_s, p) => p.slope < 0,
    },
    {
      id: 'flat',
      title: 'Make a flat line, 3 steps above the x-axis',
      hint: 'Slope 0 means flat. Then slide it up to 3.',
      check: (_s, p) => p.slope === 0 && p.intercept === 3,
    },
  ],

  intro: {
    art: chartArt,
    hook: 'Can you steer the line to the target?',
    steps: [
      { target: 'param:slope', text: 'Slope tips the line. Make it steeper!', doIt: true },
      { target: 'param:intercept', text: 'This slides the whole line up or down.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<LineState, LineParams>({
    draw(ctx, view, state, p) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const accent = themeColor('--accent')
      const line = themeColor('--line')

      const top = 40
      const size = Math.min(view.width - 24, view.height - top - 10)
      const unit = size / (2 * SPAN)
      const ox = view.width / 2
      const oy = top + size / 2
      const sx = (x: number) => ox + x * unit
      const sy = (y: number) => oy - y * unit

      // Grid + axes
      ctx.lineWidth = 1
      ctx.strokeStyle = line
      ctx.globalAlpha = 0.18
      for (let i = -SPAN; i <= SPAN; i++) {
        ctx.beginPath()
        ctx.moveTo(sx(i), sy(-SPAN))
        ctx.lineTo(sx(i), sy(SPAN))
        ctx.moveTo(sx(-SPAN), sy(i))
        ctx.lineTo(sx(SPAN), sy(i))
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.strokeStyle = ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(sx(-SPAN), oy)
      ctx.lineTo(sx(SPAN), oy)
      ctx.moveTo(ox, sy(-SPAN))
      ctx.lineTo(ox, sy(SPAN))
      ctx.stroke()
      ctx.fillStyle = muted
      ctx.font = '700 11px Andika, sans-serif'
      ctx.textAlign = 'center'
      for (let i = -SPAN + 2; i <= SPAN; i += 2) {
        if (i === 0) continue
        ctx.fillText(String(i), sx(i), oy + 14)
        ctx.fillText(String(i), ox - 12, sy(i) + 4)
      }

      // Target
      drawArt(ctx, targetArt, sx(TARGET.x), sy(TARGET.y), unit * 1.4)

      // The line (clipped to the grid)
      ctx.save()
      ctx.beginPath()
      ctx.rect(sx(-SPAN), sy(SPAN), size, size)
      ctx.clip()
      ctx.strokeStyle = accent
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(sx(-SPAN), sy(lineY(p, -SPAN)))
      ctx.lineTo(sx(SPAN), sy(lineY(p, SPAN)))
      ctx.stroke()

      // Rise/run staircase from the intercept: run 1, rise m.
      if (p.slope !== 0) {
        ctx.strokeStyle = '#e0455b'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(sx(0), sy(p.intercept))
        ctx.lineTo(sx(1), sy(p.intercept))
        ctx.lineTo(sx(1), sy(lineY(p, 1)))
        ctx.stroke()
        ctx.fillStyle = '#e0455b'
        ctx.font = '700 12px Andika, sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText(`rise ${p.slope}`, sx(1) + 4, sy(p.intercept + p.slope / 2))
        ctx.fillText('run 1', sx(0.1), sy(p.intercept) + (p.slope > 0 ? 14 : -6))
      }

      // Intercept + runner
      ctx.fillStyle = '#ffd23f'
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(sx(0), sy(p.intercept), 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      const ry = lineY(p, state.x)
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(sx(state.x), sy(ry), 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Equation + the runner's coordinates
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 20px Fredoka, Andika, sans-serif'
      const b =
        p.intercept === 0 ? '' : p.intercept > 0 ? ` + ${p.intercept}` : ` − ${-p.intercept}`
      ctx.fillText(`y = ${p.slope}x${b}`, 12, 26)
      ctx.textAlign = 'right'
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      if (Math.abs(ry) <= SPAN) {
        ctx.fillText(`(${state.x.toFixed(1)}, ${ry.toFixed(1)})`, view.width - 12, 26)
      }
    },
  }),

  formula: {
    name: 'Slope–intercept form',
    formula: <span>y = m·x + b</span>,
    description:
      'm is the slope: how much y goes up (rise) for each 1 step right (run). b is the intercept: the y value where the line crosses the y-axis.',
    variables: [
      { symbol: 'm', name: 'Slope = rise ÷ run' },
      { symbol: 'b', name: 'Intercept: where the line meets the y-axis' },
    ],
  },

  explanation: (
    <>
      <p>
        A straight line follows one rule: <strong>y = m·x + b</strong>. Pick any x, and the rule
        tells you exactly where the line is.
      </p>
      <p>
        The <strong>slope m</strong> is the staircase: for every 1 step right, the line climbs m
        steps. A negative slope means it goes downhill; zero means flat.
      </p>
      <p>
        The <strong>intercept b</strong> is where the line crosses the y-axis — it slides the whole
        line up or down without tipping it.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Multiple solutions:</strong> the target mission has seven answers on this grid (m =
        0 with b = 5, m = 1 with b = 3, m = 2 with b = 1…). Collect them and ask what pattern
        connects m and b (b = 5 − 2m).
      </p>
      <p>
        <strong>Tables:</strong> pause and read the runner’s coordinates at x = 0, 1, 2 to build a
        table of values.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'slope',
      prompt: 'In y = 2x + 1, how much does y go up when x goes up by 1?',
      options: ['1', '2', '3', '0'],
      correctIndex: 1,
      explanation: 'The slope is 2: each step right, the line climbs 2.',
    },
    {
      id: 'intercept',
      prompt: 'Where does y = 3x − 4 cross the y-axis?',
      options: ['At y = 3', 'At y = −4', 'At y = 0', 'At y = 4'],
      correctIndex: 1,
      explanation: 'At x = 0 the 3x part vanishes, leaving y = −4.',
    },
    {
      id: 'flat',
      prompt: 'Which line is flat?',
      options: ['y = x', 'y = −2x + 3', 'y = 4', 'y = 3x'],
      correctIndex: 2,
      explanation: 'y = 4 has slope 0: y stays 4 whatever x is.',
    },
  ],
})
