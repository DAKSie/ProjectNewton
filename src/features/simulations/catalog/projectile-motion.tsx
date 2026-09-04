import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Projectile Motion — the engine's reference simulation.
 *
 * This file is the complete recipe for adding a simulation to SciLab:
 * pure physics (init/step), a draw function, and declarative content.
 * Everything else — toolbar, controls, graphs, quiz, layout — is engine.
 */

interface ProjectileState {
  x: number
  y: number
  vx: number
  vy: number
  /** Mutated in place (not copied per step) to keep stepping allocation-free. */
  trail: Array<{ x: number; y: number }>
  landed: boolean
}

type ProjectileParams = {
  speed: number
  angle: number
  gravity: number
  trail: boolean
}

const DEG = Math.PI / 180
const TRAIL_SPACING = 0.35 // meters between recorded trail points

export default defineSimulation<ProjectileState, ProjectileParams>({
  id: 'projectile-motion',
  subjectId: 'physics',
  title: 'Projectile Motion',
  summary:
    'Launch a projectile, tune its speed and angle, and watch the parabola — with live height and velocity graphs.',
  description:
    'Fire a projectile and dissect its flight: how launch speed, angle, and gravity shape the trajectory, and why the path is always a parabola.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'speed',
      label: 'Launch speed',
      min: 5,
      max: 50,
      step: 1,
      unit: 'm/s',
      defaultValue: 25,
    },
    {
      kind: 'slider',
      id: 'angle',
      label: 'Launch angle',
      min: 10,
      max: 80,
      step: 1,
      unit: '°',
      defaultValue: 45,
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
    { kind: 'toggle', id: 'trail', label: 'Show trajectory trail', defaultValue: true },
  ],
  // A projectile can't change speed mid-flight — new parameters mean relaunch.
  resetOnParamChange: true,

  init: (params) => ({
    x: 0,
    y: 0,
    vx: params.speed * Math.cos(params.angle * DEG),
    vy: params.speed * Math.sin(params.angle * DEG),
    trail: [{ x: 0, y: 0 }],
    landed: false,
  }),

  step: (state, dt, params) => {
    if (state.landed) return state

    // Semi-implicit Euler: update velocity first, then position.
    const vy = state.vy - params.gravity * dt
    let x = state.x + state.vx * dt
    let y = state.y + vy * dt
    let landed = false

    if (y <= 0 && vy < 0) {
      // Interpolate the exact landing point instead of sinking underground.
      const f = state.y / (state.y - y)
      x = state.x + (x - state.x) * f
      y = 0
      landed = true
    }

    const last = state.trail[state.trail.length - 1]
    if (last && Math.hypot(x - last.x, y - last.y) >= TRAIL_SPACING) {
      state.trail.push({ x, y })
    }
    if (landed) state.trail.push({ x, y: 0 })

    return { ...state, x, y, vy, landed }
  },

  isFinished: (state) => state.landed,

  createRenderer: createCanvas2DRenderer<ProjectileState, ProjectileParams>({
    draw(ctx, view, state, params) {
      const accent = themeColor('--accent')
      const line = themeColor('--line')
      const faint = themeColor('--ink-faint')

      // World → screen fit, based on the theoretical range/apex for the
      // current parameters so the whole flight always stays in frame.
      const sin2 = Math.sin(2 * params.angle * DEG)
      const range = Math.max((params.speed ** 2 * sin2) / params.gravity, 5)
      const apex = Math.max(
        (params.speed * Math.sin(params.angle * DEG)) ** 2 / (2 * params.gravity),
        3,
      )
      const margin = 32
      const scale = Math.min(
        (view.width - margin * 2) / (range * 1.08),
        (view.height - margin * 2) / (apex * 1.3),
      )
      const originX = margin
      const groundY = view.height - margin
      const toScreen = (wx: number, wy: number): [number, number] => [
        originX + wx * scale,
        groundY - wy * scale,
      ]

      // Ground + 10 m distance ticks
      ctx.strokeStyle = line
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(0, groundY)
      ctx.lineTo(view.width, groundY)
      ctx.stroke()

      ctx.fillStyle = faint
      ctx.font = '11px Inter, sans-serif'
      ctx.textAlign = 'center'
      for (let m = 10; m * scale < view.width - margin; m += 10) {
        const [tx] = toScreen(m, 0)
        ctx.beginPath()
        ctx.moveTo(tx, groundY)
        ctx.lineTo(tx, groundY + 5)
        ctx.stroke()
        ctx.fillText(`${m} m`, tx, groundY + 18)
      }

      // Trajectory trail
      if (params.trail && state.trail.length > 1) {
        ctx.strokeStyle = accent
        ctx.globalAlpha = 0.45
        ctx.lineWidth = 2
        ctx.setLineDash([1, 6])
        ctx.lineCap = 'round'
        ctx.beginPath()
        state.trail.forEach((p, i) => {
          const [px, py] = toScreen(p.x, p.y)
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        })
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }

      const [bx, by] = toScreen(state.x, state.y)

      // Velocity vector (hidden once landed)
      if (!state.landed) {
        const vx = bx + state.vx * scale * 0.35
        const vy = by - state.vy * scale * 0.35
        ctx.strokeStyle = faint
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(vx, vy)
        ctx.stroke()
        const heading = Math.atan2(vy - by, vx - bx)
        ctx.beginPath()
        ctx.moveTo(vx, vy)
        ctx.lineTo(vx - 7 * Math.cos(heading - 0.4), vy - 7 * Math.sin(heading - 0.4))
        ctx.moveTo(vx, vy)
        ctx.lineTo(vx - 7 * Math.cos(heading + 0.4), vy - 7 * Math.sin(heading + 0.4))
        ctx.stroke()
      }

      // The projectile
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(bx, by, 7, 0, Math.PI * 2)
      ctx.fill()

      // Landing readout
      if (state.landed) {
        ctx.fillStyle = faint
        ctx.textAlign = 'center'
        ctx.fillText(`range: ${state.x.toFixed(1)} m`, bx, by - 16)
      }
    },
  }),

  formula: {
    name: 'Range of a projectile',
    formula: (
      <span>
        R = v<sub>0</sub>
        <sup>2</sup>&thinsp;sin&thinsp;2θ&nbsp;/&nbsp;g
      </span>
    ),
    description:
      'The horizontal distance travelled on flat ground. The sin 2θ factor is why 45° gives maximum range — and why complementary angles land in the same spot.',
    variables: [
      { symbol: 'R', name: 'Range', unit: 'm' },
      { symbol: <span>v₀</span>, name: 'Launch speed', unit: 'm/s' },
      { symbol: 'θ', name: 'Launch angle', unit: 'degrees' },
      { symbol: 'g', name: 'Gravitational acceleration', unit: 'm/s²' },
    ],
  },

  explanation: (
    <>
      <p>
        A projectile has <strong>two independent motions</strong>: horizontally it coasts at
        constant speed (nothing pushes or pulls it sideways), while vertically gravity constantly
        decelerates it, stops it at the apex, then accelerates it back down.
      </p>
      <p>
        Combine a straight line in x with a quadratic in y and you get a parabola. Watch the
        velocity arrow: its horizontal part never changes; only the vertical part does.
      </p>
      <p>
        Try 30° and 60° at the same speed — complementary angles share the same range, but very
        different flight times.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Discussion prompts:</strong> Why does mass not appear in any of the controls? What
        would air resistance change first — the range or the symmetry of the path?
      </p>
      <p>
        <strong>Common misconception:</strong> students often believe the velocity is zero at the
        apex. Pause the simulation at the top and point at the velocity arrow — the horizontal
        component is untouched.
      </p>
      <p>
        <strong>Cross-planet comparison:</strong> gravity at 1.6 m/s² is the Moon, 3.7 m/s² is Mars,
        24.8 m/s² is Jupiter. Same launch, wildly different ranges.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'max-range-angle',
      prompt:
        'For a fixed launch speed on flat ground (no air resistance), which angle gives the greatest range?',
      options: ['30°', '45°', '60°', '90°'],
      correctIndex: 1,
      explanation: 'Range goes as sin 2θ, which peaks when 2θ = 90° — that is, θ = 45°.',
    },
    {
      id: 'apex-velocity',
      prompt: 'At the highest point of the flight, the projectile’s velocity is…',
      options: ['Zero', 'Purely horizontal', 'Purely vertical', 'The same as at launch'],
      correctIndex: 1,
      explanation:
        'Gravity only removes the vertical component. At the apex the vertical velocity passes through zero, leaving the untouched horizontal component.',
    },
    {
      id: 'complementary-angles',
      prompt: 'Launched at the same speed, which pair of angles lands at the same distance?',
      options: ['20° and 60°', '30° and 60°', '40° and 80°', '15° and 65°'],
      correctIndex: 1,
      explanation: 'Angles that add to 90° share the same sin 2θ value: sin 60° = sin 120°.',
    },
  ],

  graphs: [
    {
      id: 'height',
      title: 'Height vs. time',
      xLabel: 'time (s)',
      yLabel: 'height (m)',
      series: [
        {
          id: 'y',
          label: 'Height',
          sample: (state, time) => ({ x: time, y: state.y }),
        },
      ],
    },
    {
      id: 'speed',
      title: 'Speed vs. time',
      description: 'Slowest at the apex — but never zero.',
      xLabel: 'time (s)',
      yLabel: 'speed (m/s)',
      series: [
        {
          id: 'v',
          label: 'Speed',
          color: 'oklch(0.7 0.15 200)',
          sample: (state, time) => ({ x: time, y: Math.hypot(state.vx, state.vy) }),
        },
      ],
    },
  ],
})
