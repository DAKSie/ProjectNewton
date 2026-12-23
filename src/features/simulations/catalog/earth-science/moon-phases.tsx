import earthArt from '@/assets/art/globe-showing-americas.svg?raw'
import moonArt from '@/assets/art/full-moon.svg?raw'
import sunArt from '@/assets/art/sun.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Moon Phases — the Sun always lights half the Moon; the phase is how much
 * of that lit half faces Earth. Left: the view from above (Sun to the left).
 * Right: the Moon as you see it from Earth, with the exact terminator shape
 * for phase angle θ: lit fraction = (1 − cos θ) / 2. Synodic month 29.53 d
 * (NASA lunar fact sheet).
 */

export const SYNODIC = 29.53

interface MoonState {
  day: number
}

type MoonParams = {
  day: number
  orbit: boolean
}

/** Phase angle θ (0 = new moon), lit fraction, and whether it is growing. */
export function phase(day: number): { theta: number; lit: number; waxing: boolean } {
  const d = ((day % SYNODIC) + SYNODIC) % SYNODIC
  const theta = (2 * Math.PI * d) / SYNODIC
  return { theta, lit: (1 - Math.cos(theta)) / 2, waxing: d < SYNODIC / 2 }
}

export function phaseName(day: number): string {
  const { lit, waxing } = phase(day)
  if (lit < 0.03) return 'New moon'
  if (lit > 0.97) return 'Full moon'
  if (Math.abs(lit - 0.5) < 0.06) return waxing ? 'First quarter' : 'Last quarter'
  if (lit < 0.5) return waxing ? 'Waxing crescent' : 'Waning crescent'
  return waxing ? 'Waxing gibbous' : 'Waning gibbous'
}

/** Shade the dark part of a moon disc of radius r centred at (cx, cy). */
function shadeMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, day: number) {
  const { theta, waxing } = phase(day)
  const cos = Math.cos(theta)
  ctx.beginPath()
  // Dark limb: left half while waxing (lit on the right), right half while waning.
  ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, waxing)
  // Back along the terminator, an ellipse with x-radius r·|cos θ|.
  ctx.ellipse(
    cx,
    cy,
    r * Math.abs(cos),
    r,
    0,
    Math.PI / 2,
    -Math.PI / 2,
    waxing ? cos > 0 : cos < 0,
  )
  ctx.closePath()
  ctx.fillStyle = 'rgba(17, 17, 17, 0.82)'
  ctx.fill()
}

export default defineSimulation<MoonState, MoonParams>({
  id: 'moon-phases',
  subjectId: 'earth-science',
  title: 'Moon Phases',
  summary: 'Move the Moon around Earth and watch it change from new to full — and see why.',
  description:
    'The Sun always lights half of the Moon. As the Moon circles Earth, we see more or less of that bright half — that is all a phase is.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'day',
      label: 'Day of the Moon’s month',
      min: 0,
      max: 29.5,
      step: 0.5,
      defaultValue: 3,
    },
    { kind: 'toggle', id: 'orbit', label: 'Let the Moon move by itself', defaultValue: false },
  ],
  resetOnParamChange: false,

  init: (p) => ({ day: p.day }),
  // 1 simulated second = 1 day when moving by itself; otherwise follow the slider.
  step: (state, dt, p) => ({ day: p.orbit ? (state.day + dt) % SYNODIC : p.day }),

  missions: [
    {
      id: 'full',
      title: 'Make a full moon',
      hint: 'A full moon happens when Earth is between the Sun and the Moon.',
      check: (s) => phase(s.day).lit >= 0.98,
    },
    {
      id: 'quarter',
      title: 'Make a first-quarter moon (right half lit)',
      hint: 'About a week after the new moon, the Moon has gone a quarter of the way round.',
      check: (s) => phase(s.day).waxing && Math.abs(phase(s.day).lit - 0.5) <= 0.05,
    },
    {
      id: 'crescent',
      title: 'Make a waning crescent (a thin smile on the left)',
      hint: 'Waning means shrinking: go past the full moon, almost back to new.',
      check: (s) => !phase(s.day).waxing && phase(s.day).lit > 0.03 && phase(s.day).lit < 0.3,
    },
  ],

  intro: {
    art: moonArt,
    hook: 'Why does the Moon change shape?',
    steps: [
      { target: 'param:day', text: 'Move the Moon around the Earth.', doIt: true },
      {
        target: 'stage',
        text: 'The Sun always lights half the Moon — on the right is what you see from Earth.',
      },
    ],
  },

  createRenderer: createCanvas2DRenderer<MoonState, MoonParams>({
    draw(ctx, view, state) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const { theta, lit } = phase(state.day)

      // ---- Top view (left): Sun's light from the left, Moon circling Earth.
      const split = view.width * 0.56
      const cx = split * 0.56
      const cy = view.height * 0.56
      const orbitR = Math.min(split * 0.36, view.height * 0.36)
      const sunSize = Math.min(64, view.height * 0.22)
      drawArt(ctx, sunArt, sunSize * 0.45, cy, sunSize)
      ctx.strokeStyle = 'rgba(255, 200, 60, 0.8)'
      ctx.lineWidth = 2
      for (let i = -2; i <= 2; i++) {
        const y = cy + i * orbitR * 0.45
        ctx.beginPath()
        ctx.moveTo(sunSize * 0.95, y)
        ctx.lineTo(sunSize * 1.35, y)
        ctx.stroke()
      }
      ctx.strokeStyle = muted
      ctx.setLineDash([3, 6])
      ctx.beginPath()
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      drawArt(ctx, earthArt, cx, cy, orbitR * 0.6)
      // New moon (θ = 0) sits between Earth and the Sun; it orbits anticlockwise.
      const mx = cx - Math.cos(theta) * orbitR
      const my = cy + Math.sin(theta) * orbitR
      const mr = Math.max(9, orbitR * 0.13)
      ctx.fillStyle = '#2a2926'
      ctx.beginPath()
      ctx.arc(mx, my, mr, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f7e9a8' // the half facing the Sun is always lit
      ctx.beginPath()
      ctx.arc(mx, my, mr, Math.PI / 2, (3 * Math.PI) / 2)
      ctx.fill()
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(mx, my, mr, 0, Math.PI * 2)
      ctx.stroke()

      // ---- View from Earth (right).
      const vx = split + (view.width - split) / 2
      const vr = Math.min((view.width - split) * 0.38, view.height * 0.3)
      // The art's moon disc has radius 14 in its 32-unit box: scale so it is exactly vr.
      drawArt(ctx, moonArt, vx, cy, (vr * 32) / 14)
      shadeMoon(ctx, vx, cy, vr, state.day)
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(vx, cy, vr, 0, Math.PI * 2)
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.fillStyle = ink
      ctx.font = '700 17px Fredoka, Andika, sans-serif'
      ctx.fillText(phaseName(state.day), vx, cy + vr + 28)
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillText(`${Math.round(lit * 100)}% lit`, vx, cy + vr + 46)
      ctx.fillText('seen from Earth', vx, cy - vr - 12)
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 15px Andika, sans-serif'
      ctx.fillText(`day ${state.day.toFixed(1)} of ${SYNODIC}`, 12, 22)
    },
  }),

  formula: {
    name: 'How much of the Moon is lit',
    formula: <span>lit = (1 − cos θ) ÷ 2</span>,
    description:
      'θ is how far the Moon has travelled since the new moon (0° new, 90° first quarter, 180° full). One full cycle of phases takes 29.53 days.',
    variables: [
      { symbol: 'θ', name: 'Phase angle: Moon’s trip round Earth since new moon', unit: 'degrees' },
    ],
  },

  explanation: (
    <>
      <p>
        The Moon makes no light of its own. The <strong>Sun always lights exactly half</strong> of
        it — the half facing the Sun.
      </p>
      <p>
        As the Moon circles Earth, we see different amounts of that bright half. When it is between
        us and the Sun, we see only the dark side: a <strong>new moon</strong>.
      </p>
      <p>
        Two weeks later it is on the far side of Earth and we see the whole bright half: a{' '}
        <strong>full moon</strong>. Growing is called <em>waxing</em>, shrinking is <em>waning</em>.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Common misconception:</strong> many students think Earth’s shadow causes the phases.
        Earth’s shadow only matters during a lunar eclipse — point at the top view, where the Moon
        is never in Earth’s shadow except right at full moon.
      </p>
      <p>
        <strong>Scale:</strong> distances are not to scale; the real Moon orbits about 30 Earth
        widths away.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'light',
      prompt: 'Where does moonlight come from?',
      options: ['The Moon glows', 'Sunlight bouncing off the Moon', 'Earth’s light', 'Stars'],
      correctIndex: 1,
      explanation: 'The Moon reflects sunlight. Half of it is always lit by the Sun.',
    },
    {
      id: 'full',
      prompt: 'During a full moon, the Moon is…',
      options: [
        'Between Earth and the Sun',
        'On the far side of Earth from the Sun',
        'Inside Earth’s shadow every time',
        'Closer to the Sun',
      ],
      correctIndex: 1,
      explanation: 'With Earth in the middle, we see the whole sunlit half of the Moon.',
    },
    {
      id: 'month',
      prompt: 'About how long does one cycle of phases take?',
      options: ['1 day', '1 week', '29.5 days', '1 year'],
      correctIndex: 2,
      explanation: 'From new moon to new moon takes 29.53 days — roughly a month.',
    },
  ],
})
