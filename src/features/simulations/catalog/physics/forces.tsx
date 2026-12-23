import crateArt from '@/assets/art/package.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Forces & Friction — Newton's second law with real friction. A crate sits
 * still until the push beats static friction (μ·m·g); once sliding,
 * a = (push − friction) / m. Friction coefficients are typical textbook
 * values for a wooden crate on each surface.
 */

const G = 9.8
const TRACK = 20 // m until the wall

export const SURFACES: Record<string, { label: string; mu: number; color: string }> = {
  ice: { label: 'Ice', mu: 0.03, color: '#bfe6ff' },
  wood: { label: 'Wood floor', mu: 0.3, color: '#d9a066' },
  carpet: { label: 'Carpet', mu: 0.6, color: '#e0567b' },
}

interface CrateState {
  x: number
  v: number
  a: number
}

type CrateParams = {
  push: number
  mass: number
  surface: string
}

export function friction(p: CrateParams): number {
  return (SURFACES[p.surface] ?? SURFACES.wood!).mu * p.mass * G
}

export default defineSimulation<CrateState, CrateParams>({
  id: 'forces',
  subjectId: 'physics',
  title: 'Forces & Friction',
  summary: 'Push a heavy crate across ice, wood, and carpet — and feel friction fight back.',
  description:
    'A crate on a floor. Push it with a force you choose: it stays put until you beat friction, then speeds up by Newton’s second law. Try ice, wood, and carpet.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'push',
      label: 'Push',
      min: 0,
      max: 200,
      step: 5,
      unit: 'N',
      defaultValue: 40,
    },
    {
      kind: 'slider',
      id: 'mass',
      label: 'Crate mass',
      min: 5,
      max: 50,
      step: 5,
      unit: 'kg',
      defaultValue: 20,
    },
    {
      kind: 'select',
      id: 'surface',
      label: 'Floor',
      defaultValue: 'wood',
      options: Object.entries(SURFACES).map(([value, s]) => ({
        value,
        label: s.label,
        description: `friction coefficient ${s.mu}`,
      })),
    },
  ],
  resetOnParamChange: ['mass', 'surface'],

  init: () => ({ x: 0, v: 0, a: 0 }),
  step: (state, dt, params) => {
    const f = friction(params)
    // At rest, static friction holds the crate until the push beats it.
    if (state.v === 0 && params.push <= f) return { ...state, a: 0 }
    const a = (params.push - f) / params.mass
    let v = state.v + a * dt
    if (v <= 0) v = 0 // friction stops the crate; it never pushes it backwards
    return { x: Math.min(TRACK, state.x + v * dt), v, a: v === 0 ? 0 : a }
  },
  isFinished: (state) => state.x >= TRACK,

  missions: [
    {
      id: 'move',
      title: 'Get the crate moving',
      hint: 'Friction holds it still. Push harder than friction pulls back.',
      check: (s) => s.v > 0.05,
    },
    {
      id: 'ice',
      title: 'Slide it on ice with a tiny push (10 N or less)',
      hint: 'Ice has almost no friction. Pick the ice floor, then push gently.',
      check: (s, p) => p.surface === 'ice' && p.push <= 10 && s.v > 0.05,
    },
    {
      id: 'fast',
      title: 'Make the crate go faster than 5 m/s',
      hint: 'Big push, light crate, slippery floor — any of these helps.',
      check: (s) => s.v >= 5,
    },
  ],

  intro: {
    art: crateArt,
    hook: 'Can you get the heavy crate sliding?',
    steps: [
      { target: 'param:push', text: 'Push harder — it moves once you beat friction.', doIt: true },
      { target: 'param:surface', text: 'Now try a slippery floor.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<CrateState, CrateParams>({
    draw(ctx, view, state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const surface = SURFACES[params.surface] ?? SURFACES.wood!
      const f = friction(params)
      const moving = state.v > 0

      const floorY = view.height * 0.72
      const size = Math.min(80, view.height * 0.3)
      // Room on the left for the friction arrow; the wall sits at the right edge.
      const startX = 100
      const wallX = view.width - 22
      const scale = (wallX - startX - size / 2) / TRACK

      // Floor strip + its texture, and the wall at the end.
      ctx.fillStyle = surface.color
      ctx.fillRect(0, floorY, view.width, view.height - floorY)
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, floorY)
      ctx.lineTo(view.width, floorY)
      ctx.stroke()
      ctx.lineWidth = 1.5
      ctx.globalAlpha = 0.35
      for (let x = (-state.x * scale) % 40; x < view.width; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, floorY + 10)
        ctx.lineTo(x + 18, floorY + 10)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = ink
      ctx.fillRect(wallX, floorY - 70, 10, 70)

      // The crate (art) and its forces as a free-body diagram from its centre.
      const cx = startX + state.x * scale
      const cy = floorY - size / 2 + 4
      drawArt(ctx, crateArt, cx, cy, size)

      const arrow = (x: number, y: number, length: number, color: string, label: string) => {
        if (Math.abs(length) < 2) return
        const dir = Math.sign(length)
        ctx.strokeStyle = color
        ctx.fillStyle = color
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + length - dir * 10, y)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(x + length, y)
        ctx.lineTo(x + length - dir * 14, y - 9)
        ctx.lineTo(x + length - dir * 14, y + 9)
        ctx.closePath()
        ctx.fill()
        ctx.font = '700 13px Andika, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(label, x + length / 2, y - 12)
      }
      const perN = Math.min(1, 85 / Math.max(params.push, f, 1))
      arrow(cx, cy - size * 0.75, params.push * perN, '#2e9e44', `push ${params.push} N`)
      // Friction matches the push while the crate is still, up to its maximum.
      const fric = moving ? f : Math.min(params.push, f)
      arrow(cx, floorY + 22, -fric * perN, '#e0455b', `friction ${fric.toFixed(0)} N`)

      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 17px Andika, sans-serif'
      ctx.fillText(
        moving ? `speed ${state.v.toFixed(1)} m/s` : 'not moving — friction wins',
        12,
        24,
      )
      // Second line only when there is room (not in the docked mini stage).
      if (view.height > 200) {
        ctx.fillStyle = muted
        ctx.font = '700 13px Andika, sans-serif'
        ctx.fillText(
          `${surface.label}: friction up to ${f.toFixed(0)} N · acceleration ${state.a.toFixed(2)} m/s²`,
          12,
          44,
        )
      }
      if (state.x >= TRACK) {
        ctx.font = '700 20px Fredoka, Andika, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('Bonk! Press start over to try again', view.width / 2, view.height * 0.3)
      }
    },
  }),

  formula: {
    name: 'Newton’s second law',
    formula: <span>a = (F − f) ÷ m</span>,
    description:
      'Acceleration is the leftover force divided by the mass. Friction f = μ × m × g fights the push; if the push is smaller than friction, nothing moves.',
    variables: [
      { symbol: 'a', name: 'Acceleration', unit: 'm/s²' },
      { symbol: 'F', name: 'Your push', unit: 'newtons (N)' },
      { symbol: 'f', name: 'Friction = μ × m × g', unit: 'N' },
      { symbol: 'm', name: 'Mass of the crate', unit: 'kg' },
    ],
  },

  explanation: (
    <>
      <p>
        <strong>Friction</strong> is a force that grips where two surfaces touch. It pushes back
        against your push — up to a limit.
      </p>
      <p>
        If your push is smaller than that limit, the crate stays still. Push harder than friction
        and the <strong>leftover force</strong> makes it speed up.
      </p>
      <p>
        Heavy crates press down harder, so they have more friction. Slippery ice has very little —
        that is why a gentle shove sends things sliding across a frozen pond.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Simplification:</strong> static and kinetic friction share one coefficient here.
        Real crates usually need a bigger push to start than to keep moving.
      </p>
      <p>
        <strong>Try:</strong> double the mass at a fixed push — the acceleration more than halves on
        wood, because friction doubles too.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'still',
      prompt: 'You push a crate with 40 N but friction can hold up to 59 N. What happens?',
      options: ['It speeds up', 'It stays still', 'It slides backwards', 'It floats'],
      correctIndex: 1,
      explanation: 'Static friction matches your push (up to its limit), so the forces balance.',
    },
    {
      id: 'ice',
      prompt: 'Why does the crate slide easily on ice?',
      options: [
        'Ice is cold',
        'Ice has very little friction',
        'The crate gets lighter',
        'Ice pushes the crate',
      ],
      correctIndex: 1,
      explanation: 'Ice’s friction coefficient is tiny, so even a small push beats friction.',
    },
    {
      id: 'mass',
      prompt: 'Same push, but the crate is twice as heavy. Its acceleration is…',
      options: ['Bigger', 'The same', 'Smaller', 'Zero always'],
      correctIndex: 2,
      explanation: 'More mass means a = F ÷ m gets smaller — and friction grows too.',
    },
  ],

  graphs: [
    {
      id: 'speed',
      title: 'Speed vs. time',
      description: 'A straight ramp: the speed grows steadily while you keep pushing.',
      xLabel: 'time (s)',
      yLabel: 'speed (m/s)',
      series: [{ id: 'v', label: 'speed', sample: (s, t) => ({ x: t, y: s.v }) }],
    },
  ],
})
