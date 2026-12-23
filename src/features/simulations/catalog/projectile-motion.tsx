import bullseyeArt from '@/assets/art/bullseye.svg?raw'
import { Rocket } from 'lucide-react'

import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Projectile Motion — a cannon game on top of the real kinematics. Aim with
 * speed/angle/gravity, press Fire!, and try to land on the target. Physics is
 * the textbook model (constant g, no air), integrated with semi-implicit Euler;
 * the landing point is interpolated exactly so hits are judged fairly.
 */

interface ProjectileState {
  x: number
  y: number
  vx: number
  vy: number
  /** Mutated in place (not copied per step) to keep stepping allocation-free. */
  trail: Array<{ x: number; y: number }>
  launched: boolean
  landed: boolean
  /** Highest point reached this shot (m). */
  maxY: number
}

type ProjectileParams = {
  speed: number
  angle: number
  gravity: number
  trail: boolean
}

const DEG = Math.PI / 180
const TRAIL_SPACING = 0.35 // meters between recorded trail points
export const TARGET_X = 60 // m
const TARGET_HALF = 3 // the mat spans 57–63 m

export function onTarget(state: ProjectileState): boolean {
  return state.landed && Math.abs(state.x - TARGET_X) <= TARGET_HALF
}

function ready(): ProjectileState {
  return { x: 0, y: 0, vx: 0, vy: 0, trail: [], launched: false, landed: false, maxY: 0 }
}

export default defineSimulation<ProjectileState, ProjectileParams>({
  id: 'projectile-motion',
  subjectId: 'physics',
  title: 'Projectile Motion',
  summary:
    'Aim a cannon, press Fire, and hit the target — then see why every flight is a parabola.',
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
    { kind: 'toggle', id: 'trail', label: 'Show the flight path', defaultValue: true },
  ],
  // New aim = the ball goes back into the cannon, ready to fire again.
  resetOnParamChange: true,

  init: ready,

  actions: [
    {
      id: 'fire',
      label: 'Fire!',
      icon: Rocket,
      restart: true,
      run: (_state, params) => ({
        ...ready(),
        vx: params.speed * Math.cos(params.angle * DEG),
        vy: params.speed * Math.sin(params.angle * DEG),
        trail: [{ x: 0, y: 0 }],
        launched: true,
      }),
    },
  ],

  step: (state, dt, params) => {
    if (!state.launched || state.landed) return state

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

    return { ...state, x, y, vy, landed, maxY: Math.max(state.maxY, y) }
  },

  isFinished: (state) => state.landed,

  missions: [
    {
      id: 'hit',
      title: 'Hit the target at 60 m!',
      hint: 'At 45° the ball flies farthest. Change the speed a little at a time, then Fire!',
      check: (state) => onTarget(state),
    },
    {
      id: 'high',
      title: 'Fly higher than 30 meters',
      hint: 'Aim steeply up (70° or more) and use a big launch speed.',
      check: (state) => state.maxY >= 30,
    },
    {
      id: 'moon',
      title: 'Hit the target on the Moon',
      hint: 'Set gravity to 1.6 (the Moon). Gravity is weak there, so you need much less speed!',
      check: (state, params) => params.gravity <= 1.7 && onTarget(state),
    },
  ],

  intro: {
    art: bullseyeArt,
    hook: 'Can you land the cannonball on the flag?',
    steps: [
      { target: 'param:angle', text: 'Aim the cannon up or down.', doIt: true },
      { target: 'action:fire', text: 'Now fire!', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<ProjectileState, ProjectileParams>({
    draw(ctx, view, state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const accent = themeColor('--accent')
      const highlight = themeColor('--highlight')
      const surface = themeColor('--surface-raised')

      // World → screen: always show the target, plus the whole predicted flight.
      const sin2 = Math.sin(2 * params.angle * DEG)
      const range = Math.max((params.speed ** 2 * sin2) / params.gravity, TARGET_X + 12)
      const apex = Math.max(
        (params.speed * Math.sin(params.angle * DEG)) ** 2 / (2 * params.gravity),
        6,
      )
      const margin = 28
      const scale = Math.min(
        (view.width - margin * 2) / (range * 1.06),
        (view.height - margin * 2 - 40) / (apex * 1.2),
      )
      const originX = margin + 6
      const groundY = view.height - margin
      const sx = (wx: number) => originX + wx * scale
      const sy = (wy: number) => groundY - wy * scale

      // Ground: flat grass block with an ink edge.
      ctx.fillStyle = '#8fe3a2'
      ctx.fillRect(0, groundY, view.width, view.height - groundY)
      ctx.strokeStyle = ink
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, groundY)
      ctx.lineTo(view.width, groundY)
      ctx.stroke()

      // Distance ticks every 10 m
      ctx.fillStyle = '#111'
      ctx.font = '700 12px Andika, sans-serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 2
      ctx.strokeStyle = '#111'
      for (let m = 10; sx(m) < view.width - 12; m += 10) {
        ctx.beginPath()
        ctx.moveTo(sx(m), groundY)
        ctx.lineTo(sx(m), groundY + 6)
        ctx.stroke()
        ctx.fillText(`${m}`, sx(m), groundY + 19)
      }

      // Target: striped mat + flag at 60 m
      const tx0 = sx(TARGET_X - TARGET_HALF)
      const tx1 = sx(TARGET_X + TARGET_HALF)
      const stripes = 6
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : '#e0455b'
        ctx.fillRect(tx0 + ((tx1 - tx0) * i) / stripes, groundY - 6, (tx1 - tx0) / stripes, 6)
      }
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2
      ctx.strokeRect(tx0, groundY - 6, tx1 - tx0, 6)
      const poleX = sx(TARGET_X)
      ctx.beginPath()
      ctx.moveTo(poleX, groundY - 6)
      ctx.lineTo(poleX, groundY - 46)
      ctx.stroke()
      ctx.fillStyle = '#e0455b'
      ctx.beginPath()
      ctx.moveTo(poleX, groundY - 46)
      ctx.lineTo(poleX + 22, groundY - 39)
      ctx.lineTo(poleX, groundY - 32)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Flight path
      if (params.trail && state.trail.length > 1) {
        ctx.strokeStyle = accent
        ctx.lineWidth = 3
        ctx.setLineDash([2, 7])
        ctx.lineCap = 'round'
        ctx.beginPath()
        state.trail.forEach((p, i) =>
          i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y)),
        )
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Cannon: barrel rotated to the launch angle, on a wheel.
      const cx = sx(0)
      const cy = groundY - 12
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-params.angle * DEG)
      ctx.fillStyle = ink
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2
      ctx.fillRect(-6, -8, 42, 16)
      ctx.fillStyle = highlight
      ctx.fillRect(28, -8, 8, 16)
      ctx.strokeRect(-6, -8, 42, 16)
      ctx.restore()
      ctx.fillStyle = surface
      ctx.beginPath()
      ctx.arc(cx, cy, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = ink
      ctx.stroke()

      // Velocity arrow while flying
      const bx = state.launched ? sx(state.x) : cx + Math.cos(params.angle * DEG) * 30
      const by = state.launched ? sy(state.y) : cy - Math.sin(params.angle * DEG) * 30
      if (state.launched && !state.landed) {
        const vx = bx + state.vx * scale * 0.35
        const vy = by - state.vy * scale * 0.35
        ctx.strokeStyle = muted
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(vx, vy)
        const heading = Math.atan2(vy - by, vx - bx)
        ctx.moveTo(vx, vy)
        ctx.lineTo(vx - 8 * Math.cos(heading - 0.4), vy - 8 * Math.sin(heading - 0.4))
        ctx.moveTo(vx, vy)
        ctx.lineTo(vx - 8 * Math.cos(heading + 0.4), vy - 8 * Math.sin(heading + 0.4))
        ctx.stroke()
      }

      // The ball
      ctx.fillStyle = accent
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(bx, by, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // HUD + result banner
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 15px Andika, sans-serif'
      ctx.fillText(`distance ${state.x.toFixed(1)} m · height ${state.y.toFixed(1)} m`, 12, 22)
      ctx.textAlign = 'center'
      ctx.font = '700 22px Fredoka, Andika, sans-serif'
      if (!state.launched) {
        ctx.fillText('Aim, then press Fire!', view.width / 2, view.height * 0.38)
      } else if (state.landed) {
        const hit = onTarget(state)
        const off = Math.abs(state.x - TARGET_X)
        ctx.fillStyle = hit ? themeColor('--success') : ink
        ctx.fillText(
          hit ? 'HIT! Right on target!' : `Missed by ${off.toFixed(1)} m — try again!`,
          view.width / 2,
          view.height * 0.38,
        )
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
          color: 'var(--chart-2)',
          sample: (state, time) => ({ x: time, y: Math.hypot(state.vx, state.vy) }),
        },
      ],
    },
  ],
})
