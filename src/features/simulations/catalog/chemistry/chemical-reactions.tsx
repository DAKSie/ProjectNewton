import collisionArt from '@/assets/art/collision.svg?raw'
import { createCanvas2DRenderer, fitWorld } from '@/features/simulations/engine/canvas2d'
import {
  bounceWalls,
  collideElastic,
  spawnParticles,
  type Particle,
} from '@/features/simulations/engine/particles2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Chemical Reactions — collision theory made visible. A (red) and B (blue)
 * particles react to AB (purple) only when they collide hard enough to clear
 * the activation energy. Concentration curves draw themselves live.
 */

const WORLD_W = 100
const WORLD_H = 64

const KIND_A = 0
const KIND_B = 1
const KIND_AB = 2

const COLORS: Record<number, string> = {
  [KIND_A]: 'oklch(0.62 0.21 25)',
  [KIND_B]: 'oklch(0.58 0.18 255)',
  [KIND_AB]: 'oklch(0.55 0.22 300)',
}

interface ReactionState {
  particles: Particle[]
  reacted: number
}

type ReactionParams = {
  countA: number
  countB: number
  temperature: number
  activationEnergy: number
}

/** Thermal speed scale for the initial velocities. */
function thermalSpeed(temperature: number): number {
  return 16 * Math.sqrt(temperature / 300)
}

/** Relative speed a colliding pair must exceed to react. */
function reactionThreshold(activationEnergy: number): number {
  return 10 + activationEnergy * 0.45
}

function count(particles: Particle[], kind: number): number {
  let n = 0
  for (const p of particles) if (p.kind === kind) n++
  return n
}

export default defineSimulation<ReactionState, ReactionParams>({
  id: 'chemical-reactions',
  subjectId: 'chemistry',
  title: 'Chemical Reactions',
  summary:
    'Watch A + B → AB happen collision by collision, and see how temperature and activation energy control the rate.',
  description:
    'Collision theory, live: red A and blue B particles react only when they collide with enough energy. Raise the temperature or lower the activation energy and watch the rate respond.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'countA',
      label: 'Particles of A',
      min: 5,
      max: 40,
      step: 1,
      defaultValue: 25,
    },
    {
      kind: 'slider',
      id: 'countB',
      label: 'Particles of B',
      min: 5,
      max: 40,
      step: 1,
      defaultValue: 25,
    },
    {
      kind: 'slider',
      id: 'temperature',
      label: 'Temperature',
      min: 100,
      max: 1000,
      step: 10,
      unit: 'K',
      defaultValue: 300,
    },
    {
      kind: 'slider',
      id: 'activationEnergy',
      label: 'Activation energy',
      min: 0,
      max: 100,
      step: 1,
      unit: 'kJ/mol',
      defaultValue: 35,
    },
  ],
  // New concentrations or temperature mean a fresh flask.
  resetOnParamChange: true,

  init: (params) => {
    const speed = thermalSpeed(params.temperature)
    const a = spawnParticles(params.countA, WORLD_W, WORLD_H, speed, { r: 1.5, kind: KIND_A })
    const b = spawnParticles(params.countB, WORLD_W, WORLD_H, speed, { r: 1.5, kind: KIND_B })
    return { particles: [...a, ...b], reacted: 0 }
  },

  step: (state, dt, params) => {
    const threshold = reactionThreshold(params.activationEnergy)
    const { particles } = state

    for (const p of particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      bounceWalls(p, WORLD_W, WORLD_H)
    }

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i]!
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j]!
        const dx = b.x - a.x
        const dy = b.y - a.y
        if (dx * dx + dy * dy > (a.r + b.r) ** 2) continue

        const isPair =
          (a.kind === KIND_A && b.kind === KIND_B) || (a.kind === KIND_B && b.kind === KIND_A)
        const relSpeed = Math.hypot(a.vx - b.vx, a.vy - b.vy)

        if (isPair && relSpeed > threshold) {
          // Successful collision: merge into AB, conserving momentum.
          a.kind = KIND_AB
          a.r = 2.1
          a.x = (a.x + b.x) / 2
          a.y = (a.y + b.y) / 2
          a.vx = (a.vx * a.m + b.vx * b.m) / (a.m + b.m)
          a.vy = (a.vy * a.m + b.vy * b.m) / (a.m + b.m)
          a.m = a.m + b.m
          particles.splice(j, 1)
          state.reacted++
          break
        }
        collideElastic(a, b)
      }
    }
    return state
  },

  isFinished: (state) =>
    count(state.particles, KIND_A) === 0 || count(state.particles, KIND_B) === 0,

  missions: [
    // Thresholds come from measured runs: at the default settings 10 s gives
    // 9–19 molecules; hot with no barrier gives 21+. (See simulations.test.ts.)
    {
      id: 'fast',
      title: 'Speed it up: make 20 AB molecules in 10 seconds',
      hint: 'Hotter particles crash harder. Raise the temperature and lower the activation energy.',
      check: (s, _p, ctx) => s.reacted >= 20 && ctx.time <= 10,
    },
    {
      id: 'stop',
      title: 'Stop the reaction: nothing reacts for 10 seconds',
      hint: 'Make crashes gentle (low temperature) and the barrier high (big activation energy).',
      check: (s, _p, ctx) => ctx.time >= 10 && s.reacted === 0,
    },
    {
      id: 'catalyst',
      title: 'Be a catalyst: make 15 molecules in 10 s at only 200 K',
      hint: 'A catalyst lowers the energy barrier. Keep it cold, but drag the activation energy down.',
      check: (s, p, ctx) => p.temperature <= 200 && s.reacted >= 15 && ctx.time <= 10,
    },
  ],

  intro: {
    art: collisionArt,
    hook: 'Make particles crash and react!',
    steps: [
      {
        target: 'param:temperature',
        text: 'Heat makes particles faster — and their crashes harder.',
        doIt: true,
      },
      { target: 'stage', text: 'Red A and blue B that crash hard enough join into purple AB.' },
    ],
  },

  createRenderer: createCanvas2DRenderer<ReactionState, ReactionParams>({
    draw(ctx, view, state) {
      const fit = fitWorld(view, WORLD_W, WORLD_H, 28)
      const line = themeColor('--line')
      const faint = themeColor('--ink-faint')

      ctx.strokeStyle = line
      ctx.lineWidth = 1.5
      ctx.strokeRect(fit.toX(0), fit.toY(WORLD_H), WORLD_W * fit.scale, WORLD_H * fit.scale)

      for (const p of state.particles) {
        ctx.fillStyle = COLORS[p.kind] ?? COLORS[KIND_AB]!
        ctx.beginPath()
        ctx.arc(fit.toX(p.x), fit.toY(p.y), p.r * fit.scale, 0, Math.PI * 2)
        ctx.fill()
      }

      const nA = count(state.particles, KIND_A)
      const nB = count(state.particles, KIND_B)
      ctx.font = '600 13px Andika, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillStyle = COLORS[KIND_A]!
      ctx.fillText(`A: ${nA}`, fit.toX(0), fit.toY(WORLD_H) - 12)
      ctx.fillStyle = COLORS[KIND_B]!
      ctx.fillText(`B: ${nB}`, fit.toX(0) + 60, fit.toY(WORLD_H) - 12)
      ctx.fillStyle = COLORS[KIND_AB]!
      ctx.fillText(`AB: ${state.reacted}`, fit.toX(0) + 120, fit.toY(WORLD_H) - 12)

      if (nA === 0 || nB === 0) {
        ctx.fillStyle = faint
        ctx.textAlign = 'right'
        ctx.fillText('Limiting reagent used up', fit.toX(WORLD_W), fit.toY(WORLD_H) - 12)
      }
    },
  }),

  formula: {
    name: 'Arrhenius equation',
    formula: (
      <span>
        k = A·e<sup>−Ea/RT</sup>
      </span>
    ),
    description:
      'The rate constant grows when activation energy falls or temperature rises — exactly what you can verify with the two sliders.',
    variables: [
      { symbol: 'k', name: 'Rate constant' },
      { symbol: 'A', name: 'Collision frequency factor' },
      { symbol: <span>E&#8336;</span>, name: 'Activation energy', unit: 'kJ/mol' },
      { symbol: 'T', name: 'Absolute temperature', unit: 'K' },
    ],
  },

  explanation: (
    <>
      <p>
        Reactions are <strong>collisions with consequences</strong>. A and B particles bump into
        each other constantly, but only collisions carrying more energy than the activation barrier
        produce AB — the rest just bounce.
      </p>
      <p>
        Raising the temperature makes every particle faster, so a much larger share of collisions
        clears the barrier. Lowering the activation energy (what a catalyst does) achieves the same
        rate boost without any extra heat.
      </p>
      <p>
        The concentration graph shows the classic kinetics curve: steep at first, flattening as
        reactants run out.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Rate experiment:</strong> have students time how long 50% completion takes at 300 K
        vs 600 K with fixed activation energy — then hold temperature and halve the activation
        energy instead. Which lever is stronger?
      </p>
      <p>
        <strong>Limiting reagent:</strong> set A = 10, B = 40. The run auto-pauses when A runs out,
        with B left over — a visual definition of “limiting”.
      </p>
      <p>
        <strong>Simplification to note:</strong> real reactions also need correct collision
        orientation; this model treats every energetic collision as successful.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'collision-requirement',
      prompt: 'According to collision theory, a collision produces a reaction only if…',
      options: [
        'The particles are moving in opposite directions',
        'It carries at least the activation energy',
        'Both particles are the same type',
        'The temperature is above 300 K',
      ],
      correctIndex: 1,
      explanation:
        'Most collisions are harmless bounces. Only those with energy above the activation barrier can break bonds and form new ones.',
    },
    {
      id: 'temperature-rate',
      prompt: 'Raising the temperature speeds up a reaction mainly because…',
      options: [
        'Particles get bigger',
        'More collisions have enough energy to react',
        'The activation energy decreases',
        'The particles attract each other more',
      ],
      correctIndex: 1,
      explanation:
        'Temperature does not change the barrier itself — it changes how many collisions have the energy to clear it. Even a modest warm-up multiplies that fraction dramatically.',
    },
    {
      id: 'catalyst',
      prompt: 'In this model, what would adding a catalyst correspond to?',
      options: [
        'Increasing the number of A particles',
        'Increasing the temperature',
        'Lowering the activation energy slider',
        'Making the box smaller',
      ],
      correctIndex: 2,
      explanation:
        'A catalyst offers an easier pathway — a lower activation energy — without being consumed or heating anything.',
    },
  ],

  graphs: [
    {
      id: 'concentrations',
      title: 'Particle counts over time',
      description: 'The classic kinetics curve: fast start, slow finish.',
      xLabel: 'time (s)',
      yLabel: 'count',
      series: [
        {
          id: 'a',
          label: 'A',
          color: COLORS[KIND_A]!,
          sample: (state, time) => ({ x: time, y: count(state.particles, KIND_A) }),
        },
        {
          id: 'b',
          label: 'B',
          color: COLORS[KIND_B]!,
          sample: (state, time) => ({ x: time, y: count(state.particles, KIND_B) }),
        },
        {
          id: 'ab',
          label: 'AB',
          color: COLORS[KIND_AB]!,
          sample: (state, time) => ({ x: time, y: state.reacted }),
        },
      ],
    },
  ],
})
