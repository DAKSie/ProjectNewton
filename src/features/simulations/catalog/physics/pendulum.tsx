import mantelpieceClockArt from '@/assets/art/mantelpiece-clock.svg?raw'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Simple Pendulum — the full nonlinear equation θ'' = −(g/L)·sin θ − c·θ',
 * not the small-angle shortcut. The stage measures the real period from
 * zero crossings and compares it to T = 2π√(L/g), so students discover for
 * themselves where the textbook formula stops being true.
 */

interface PendulumState {
  theta: number
  omega: number
  /** Time of the last upward zero crossing, used to measure the period. */
  lastCrossing: number | null
  measuredPeriod: number | null
  time: number
}

type PendulumParams = {
  length: number
  gravity: number
  amplitude: number
  damping: number
}

const DEG = Math.PI / 180

export function smallAnglePeriod(length: number, gravity: number): number {
  return 2 * Math.PI * Math.sqrt(length / gravity)
}

export function stepPendulum(state: PendulumState, dt: number, p: PendulumParams): PendulumState {
  // Semi-implicit (symplectic) Euler: energy stays bounded over long runs.
  const alpha = -(p.gravity / p.length) * Math.sin(state.theta) - p.damping * state.omega
  const omega = state.omega + alpha * dt
  const theta = state.theta + omega * dt
  const time = state.time + dt

  let { lastCrossing, measuredPeriod } = state
  // Upward zero crossing (θ goes − → +) happens once per full period.
  if (state.theta < 0 && theta >= 0) {
    const crossing = time - dt * (theta / (theta - state.theta))
    if (lastCrossing !== null) measuredPeriod = crossing - lastCrossing
    lastCrossing = crossing
  }
  return { theta, omega, lastCrossing, measuredPeriod, time }
}

export default defineSimulation<PendulumState, PendulumParams>({
  id: 'pendulum',
  subjectId: 'physics',
  title: 'Simple Pendulum',
  summary:
    'Swing a pendulum, measure its period live, and find out when T = 2π√(L/g) stops telling the truth.',
  description:
    'A pendulum driven by the full equation of motion. Change the length, gravity, and release angle, and compare the measured period with the small-angle formula.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'length',
      label: 'String length',
      min: 0.2,
      max: 3,
      step: 0.1,
      unit: 'm',
      // Not 1 m: a 1 m pendulum already swings in 2 s, and finding that is mission 1.
      defaultValue: 1.5,
    },
    {
      kind: 'slider',
      id: 'gravity',
      label: 'Gravity',
      min: 1.6,
      max: 24.8,
      step: 0.1,
      unit: 'm/s²',
      defaultValue: 9.8,
    },
    {
      kind: 'slider',
      id: 'amplitude',
      label: 'Release angle',
      min: 5,
      max: 170,
      step: 1,
      unit: '°',
      defaultValue: 20,
    },
    {
      kind: 'slider',
      id: 'damping',
      label: 'Air resistance',
      min: 0,
      max: 1,
      step: 0.05,
      unit: '1/s',
      defaultValue: 0,
    },
  ],
  resetOnParamChange: true,

  init: (params) => ({
    // Released at rest on the left so the first upward crossing is a clean start.
    theta: -params.amplitude * DEG,
    omega: 0,
    lastCrossing: null,
    measuredPeriod: null,
    time: 0,
  }),
  step: stepPendulum,

  missions: [
    {
      id: 'two-seconds',
      title: 'Make one full swing take 2 seconds',
      hint: 'Keep the release angle small and try a string about 1 m long on Earth (g = 9.8).',
      check: (s) => s.measuredPeriod !== null && Math.abs(s.measuredPeriod - 2) <= 0.05,
    },
    {
      id: 'moon',
      title: 'Swing slow-motion on the Moon',
      hint: 'Set gravity to 1.6 (the Moon) and watch how long one swing takes now.',
      check: (s, p) => p.gravity <= 1.7 && s.measuredPeriod !== null && s.measuredPeriod >= 4,
    },
    {
      id: 'break-formula',
      title: 'Break the formula: make it 10% off',
      hint: 'The formula only works for small swings. Pull the pendulum way back — past 75°.',
      check: (s, p) =>
        s.measuredPeriod !== null && s.measuredPeriod / smallAnglePeriod(p.length, p.gravity) > 1.1,
    },
  ],

  intro: {
    art: mantelpieceClockArt,
    hook: 'Can you make a pendulum tick like a clock?',
    steps: [
      {
        target: 'param:length',
        text: 'Change the string length — watch the swing speed.',
        doIt: true,
      },
      { target: 'stage', text: 'One swing there and back is timed live at the bottom.' },
    ],
  },

  createRenderer: createCanvas2DRenderer<PendulumState, PendulumParams>({
    draw(ctx, view, state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const accent = themeColor('--accent')

      const pivotX = view.width / 2
      const pivotY = 48
      const scale = Math.min((view.height - pivotY - 50) / 3, (view.width / 2 - 30) / 3)
      const rod = params.length * scale
      const bx = pivotX + Math.sin(state.theta) * rod
      const by = pivotY + Math.cos(state.theta) * rod

      // Release-angle arc guide
      ctx.strokeStyle = muted
      ctx.lineWidth = 1
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      const a = params.amplitude * DEG
      ctx.arc(pivotX, pivotY, rod, Math.PI / 2 - a, Math.PI / 2 + a)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(pivotX, pivotY)
      ctx.lineTo(pivotX, pivotY + rod + 20)
      ctx.stroke()
      ctx.setLineDash([])

      // Ceiling mount
      ctx.fillStyle = ink
      ctx.fillRect(pivotX - 40, pivotY - 10, 80, 8)

      // Rod + bob
      ctx.strokeStyle = ink
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(pivotX, pivotY)
      ctx.lineTo(bx, by)
      ctx.stroke()
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(bx, by, 16, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()

      // Readouts
      const predicted = smallAnglePeriod(params.length, params.gravity)
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 15px Andika, sans-serif'
      ctx.fillText(`θ = ${(state.theta / DEG).toFixed(1)}°`, 16, 26)
      ctx.font = '13px Andika, sans-serif'
      ctx.fillStyle = muted
      ctx.fillText(`2π√(L/g) = ${predicted.toFixed(3)} s`, 16, view.height - 34)
      ctx.fillStyle = ink
      ctx.fillText(
        state.measuredPeriod === null
          ? 'measured T: swinging…'
          : `measured T = ${state.measuredPeriod.toFixed(3)} s (${(
              ((state.measuredPeriod - predicted) / predicted) *
              100
            ).toFixed(1)}%)`,
        16,
        view.height - 14,
      )
    },
  }),

  formula: {
    name: 'Period of a pendulum (small angles)',
    formula: <span>T = 2π&thinsp;√(L&thinsp;/&thinsp;g)</span>,
    description:
      'Valid when sin θ ≈ θ, i.e. small swings. Notice what is missing: the mass of the bob and the size of the swing. At large angles the true period grows longer than this formula predicts.',
    variables: [
      { symbol: 'T', name: 'Period (one full swing there and back)', unit: 's' },
      { symbol: 'L', name: 'String length', unit: 'm' },
      { symbol: 'g', name: 'Gravitational acceleration', unit: 'm/s²' },
    ],
  },

  explanation: (
    <>
      <p>
        Gravity pulls the bob back toward the bottom with a force proportional to{' '}
        <strong>sin θ</strong>. For small angles sin θ ≈ θ, the restoring force is proportional to
        displacement, and the motion is <strong>simple harmonic</strong>: the period does not depend
        on how far you pull it back.
      </p>
      <p>
        Galileo noticed this with a swinging church lamp. Try it: at 10° and 20° the measured period
        barely differs from the formula. Push the release angle past 60° and the measurement drifts
        several percent longer — the small-angle approximation is breaking.
      </p>
      <p>
        Quadruple the length and the period doubles. That square root is why grandfather clocks have
        long pendulums: a 1 m pendulum ticks almost exactly once per second each way.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Inquiry task:</strong> have students record T for L = 0.25, 1, and 2.25 m and
        discover T ∝ √L before showing the formula.
      </p>
      <p>
        <strong>Model check:</strong> at 90° the exact period is about 18% longer than 2π√(L/g); at
        170° it is more than double. The readout percentage shows this directly.
      </p>
      <p>
        <strong>Misconception:</strong> many students expect a heavier bob to swing faster. There is
        deliberately no mass slider — ask them why it would make no difference.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'length-period',
      prompt: 'If you make a pendulum four times longer, its period becomes…',
      options: ['Four times longer', 'Twice as long', 'Half as long', 'Unchanged'],
      correctIndex: 1,
      explanation: 'T ∝ √L, and √4 = 2.',
    },
    {
      id: 'mass',
      prompt: 'Doubling the mass of the bob (no air resistance) makes the period…',
      options: ['Twice as long', 'Half as long', 'Unchanged', 'Four times longer'],
      correctIndex: 2,
      explanation:
        'A heavier bob feels more gravitational force but has proportionally more inertia. The two cancel, so mass drops out of the formula.',
    },
    {
      id: 'large-angle',
      prompt: 'Released from 80° instead of 10°, the measured period is…',
      options: [
        'Exactly the same',
        'Noticeably longer than 2π√(L/g)',
        'Noticeably shorter than 2π√(L/g)',
        'Zero',
      ],
      correctIndex: 1,
      explanation:
        'The formula assumes sin θ ≈ θ. At large angles the restoring force is weaker than that approximation assumes, so each swing takes longer.',
    },
  ],

  graphs: [
    {
      id: 'angle',
      title: 'Angle vs. time',
      description: 'A sine wave for small swings; flattened peaks for large ones.',
      xLabel: 'time (s)',
      yLabel: 'angle (°)',
      series: [{ id: 'theta', label: 'θ', sample: (s, t) => ({ x: t, y: s.theta / DEG }) }],
    },
    {
      id: 'velocity',
      title: 'Angular velocity vs. time',
      description: 'Fastest at the bottom, momentarily zero at each turning point.',
      xLabel: 'time (s)',
      yLabel: 'ω (°/s)',
      series: [
        {
          id: 'omega',
          label: 'ω',
          color: 'var(--chart-2)',
          sample: (s, t) => ({ x: t, y: s.omega / DEG }),
        },
      ],
    },
  ],
})
