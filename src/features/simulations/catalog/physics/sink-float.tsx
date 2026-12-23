import { ArrowDownToLine } from 'lucide-react'

import anchorArt from '@/assets/art/anchor.svg?raw'
import appleArt from '@/assets/art/red-apple.svg?raw'
import coinArt from '@/assets/art/coin.svg?raw'
import eggArt from '@/assets/art/egg.svg?raw'
import iceArt from '@/assets/art/ice.svg?raw'
import rockArt from '@/assets/art/rock.svg?raw'
import waveArt from '@/assets/art/water-wave.svg?raw'
import woodArt from '@/assets/art/wood.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Sink or Float — Archimedes' principle. An object (a 20 cm cube of each
 * material) is dropped into a tank; buoyancy = liquid density × submerged
 * volume × g. It settles where the fraction underwater equals
 * object density ÷ liquid density, or sinks if that is more than 1.
 * Densities (g/cm³) are typical reference values.
 */

export const OBJECTS: Record<string, { label: string; density: number; art: string }> = {
  wood: { label: 'Wood log', density: 0.5, art: woodArt },
  apple: { label: 'Apple', density: 0.8, art: appleArt },
  ice: { label: 'Ice cube', density: 0.917, art: iceArt },
  egg: { label: 'Fresh egg', density: 1.08, art: eggArt },
  rock: { label: 'Rock (granite)', density: 2.7, art: rockArt },
  anchor: { label: 'Steel anchor', density: 7.85, art: anchorArt },
  coin: { label: 'Copper coin', density: 8.96, art: coinArt },
}

export const LIQUIDS: Record<string, { label: string; density: number; color: string }> = {
  water: { label: 'Fresh water', density: 1.0, color: 'rgba(80, 170, 255, 0.45)' },
  salty: { label: 'Very salty water', density: 1.24, color: 'rgba(60, 200, 190, 0.45)' },
  oil: { label: 'Cooking oil', density: 0.92, color: 'rgba(245, 200, 60, 0.45)' },
  honey: { label: 'Honey', density: 1.42, color: 'rgba(230, 140, 20, 0.55)' },
}

const SIDE = 0.2 // m, the object's size
const DEPTH = 0.5 // m of liquid (only the density ratio decides sink/float)
const G = 9.8

interface DropState {
  /** Height of the object's bottom above the liquid surface (m; negative = under). */
  y: number
  v: number
  dropped: boolean
  /** Seconds since the drop (to decide when it has settled). */
  t: number
}

type DropParams = {
  object: string
  liquid: string
}

/** Fraction of the object below the surface. */
export function submerged(y: number): number {
  return Math.min(1, Math.max(0, -y / SIDE))
}

/** Settled and floating at the surface (not resting on the bottom). */
export function floating(s: DropState): boolean {
  return s.dropped && s.t > 2 && Math.abs(s.v) < 0.02 && s.y > -DEPTH + 0.001
}

const held = (): DropState => ({ y: 0.25, v: 0, dropped: false, t: 0 })

export default defineSimulation<DropState, DropParams>({
  id: 'sink-float',
  subjectId: 'physics',
  title: 'Sink or Float',
  summary: 'Drop an apple, an egg, or an anchor into water, oil, or honey — then explain why.',
  description:
    'Guess first, then drop it! Whether something floats depends on its density compared with the liquid’s — and how much of it hides underwater tells you exactly how they compare.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'select',
      id: 'object',
      label: 'Object',
      defaultValue: 'rock',
      options: Object.entries(OBJECTS).map(([value, o]) => ({
        value,
        label: o.label,
        description: `${o.density} g/cm³`,
      })),
    },
    {
      kind: 'select',
      id: 'liquid',
      label: 'Liquid',
      defaultValue: 'water',
      options: Object.entries(LIQUIDS).map(([value, l]) => ({
        value,
        label: l.label,
        description: `${l.density} g/cm³`,
      })),
    },
  ],
  // A new object or liquid: hold it above the tank, ready to drop.
  resetOnParamChange: true,

  init: held,
  actions: [
    {
      id: 'drop',
      label: 'Drop it!',
      icon: ArrowDownToLine,
      restart: true,
      run: () => ({ ...held(), dropped: true }),
    },
  ],

  step: (state, dt, params) => {
    if (!state.dropped) return state
    const rhoObject = (OBJECTS[params.object] ?? OBJECTS.rock!).density
    const rhoLiquid = (LIQUIDS[params.liquid] ?? LIQUIDS.water!).density
    const f = submerged(state.y)
    // Net acceleration per unit mass: buoyancy − weight, plus water drag.
    const a = G * ((rhoLiquid * f) / rhoObject - 1) - 6 * f * state.v
    let v = state.v + a * dt
    let y = state.y + v * dt
    if (y <= -DEPTH) {
      y = -DEPTH // resting on the bottom
      v = 0
    }
    return { y, v, dropped: true, t: state.t + dt }
  },

  missions: [
    {
      id: 'float',
      title: 'Find something that floats in fresh water',
      hint: 'Things lighter than water for their size float. Try wood or an apple.',
      check: (s, p) => p.liquid === 'water' && floating(s),
    },
    {
      id: 'egg',
      title: 'Make the egg float',
      hint: 'An egg sinks in plain water. Make the water heavier — add lots of salt!',
      check: (s, p) => p.object === 'egg' && floating(s),
    },
    {
      id: 'iceberg',
      title: 'Show why only the tip of an iceberg sticks out',
      hint: 'Drop the ice cube into fresh water and see how much stays underwater.',
      check: (s, p) => p.object === 'ice' && p.liquid === 'water' && floating(s),
    },
  ],

  intro: {
    art: waveArt,
    hook: 'Will it sink or float? Guess, then drop it!',
    steps: [
      { target: 'param:object', text: 'Pick something to drop.', doIt: true },
      { target: 'action:drop', text: 'Guess first: sink or float? Then drop it!', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<DropState, DropParams>({
    draw(ctx, view, state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const object = OBJECTS[params.object] ?? OBJECTS.rock!
      const liquid = LIQUIDS[params.liquid] ?? LIQUIDS.water!

      // Tank: half a metre of liquid, drawn to fit under the readouts.
      const top = 80
      const scale = (view.height - top - 12) / (DEPTH + 0.32)
      const surfaceY = top + 0.32 * scale
      const bottomY = surfaceY + DEPTH * scale
      const tankW = Math.min(view.width - 40, 340)
      const left = (view.width - tankW) / 2
      // The object (art) first, then the see-through liquid over it: whatever is
      // under the surface is tinted by the liquid, the rest stays dry.
      const size = SIDE * scale
      const objY = surfaceY - state.y * scale - size / 2
      drawArt(ctx, object.art, view.width / 2, objY, size * 1.15)

      ctx.fillStyle = liquid.color
      ctx.fillRect(left, surfaceY, tankW, bottomY - surfaceY)
      ctx.strokeStyle = ink
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(left, surfaceY - 0.25 * scale)
      ctx.lineTo(left, bottomY)
      ctx.lineTo(left + tankW, bottomY)
      ctx.lineTo(left + tankW, surfaceY - 0.25 * scale)
      ctx.stroke()

      ctx.strokeStyle = ink
      ctx.lineWidth = 2
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(left, surfaceY)
      ctx.lineTo(left + tankW, surfaceY)
      ctx.stroke()
      ctx.setLineDash([])

      // Readouts + result
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 16px Andika, sans-serif'
      ctx.fillText(`${object.label} ${object.density} g/cm³`, 12, 24)
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillText(`${liquid.label} ${liquid.density} g/cm³`, 12, 44)
      ctx.textAlign = 'center'
      ctx.font = '700 19px Fredoka, Andika, sans-serif'
      ctx.fillStyle = ink
      if (!state.dropped) {
        ctx.fillText('Sink or float? Guess, then drop it!', view.width / 2, 70)
      } else if (state.t > 2 && Math.abs(state.v) < 0.02) {
        const f = submerged(state.y)
        ctx.fillText(
          state.y <= -DEPTH + 0.001
            ? 'It sinks!'
            : `It floats — ${Math.round(f * 100)}% underwater`,
          view.width / 2,
          70,
        )
      }
    },
  }),

  formula: {
    name: 'Archimedes’ principle',
    formula: <span>floats if ρ object &lt; ρ liquid</span>,
    description:
      'A liquid pushes up with the weight of the liquid an object moves aside. A floating object sinks until that push equals its weight — so the fraction underwater is ρ object ÷ ρ liquid.',
    variables: [
      { symbol: 'ρ', name: 'Density: how heavy something is for its size', unit: 'g/cm³' },
    ],
  },

  explanation: (
    <>
      <p>
        Whether something floats is not about being heavy — it is about being heavy{' '}
        <strong>for its size</strong>. That is called <strong>density</strong>.
      </p>
      <p>
        Water pushes up on anything in it. If an object is less dense than the liquid, the push wins
        and it floats. More dense, and it sinks.
      </p>
      <p>
        Salt makes water denser. That is why a fresh egg sinks in a glass of water but floats in
        very salty water — and why people float so easily in the Dead Sea.
      </p>
      <p>
        Ice is 92% as dense as water, so 92% of an iceberg hides underwater. Only the tip shows!
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Predict–observe–explain:</strong> have students commit to “sink” or “float” before
        each drop. The anchor vs. a real steel ship is a great follow-up: shape traps air.
      </p>
      <p>
        <strong>Numbers:</strong> densities are reference values (granite 2.7, steel 7.85, copper
        8.96 g/cm³). A fresh egg is about 1.08; old eggs lose water and can float in plain water.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'density',
      prompt: 'A thing floats in water when it is…',
      options: ['Heavier than the water', 'Less dense than the water', 'Very big', 'Made of metal'],
      correctIndex: 1,
      explanation: 'Density decides it: less dense than the liquid means the upward push wins.',
    },
    {
      id: 'salt',
      prompt: 'Why does an egg float in very salty water?',
      options: [
        'Salt makes the egg lighter',
        'Salt makes the water denser than the egg',
        'Salty water is colder',
        'Eggs like salt',
      ],
      correctIndex: 1,
      explanation: 'Dissolved salt packs more mass into the same space, so the water gets denser.',
    },
    {
      id: 'iceberg',
      prompt: 'About how much of an iceberg is underwater?',
      options: ['One tenth', 'Half', 'Nine tenths', 'All of it'],
      correctIndex: 2,
      explanation: 'Ice is about 0.92 as dense as water, so about 92% sits below the surface.',
    },
  ],
})
