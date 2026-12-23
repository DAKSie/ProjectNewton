import introArt from '@/assets/art/ice.svg?raw'
import { createCanvas2DRenderer, fitWorld } from '@/features/simulations/engine/canvas2d'
import {
  averageSpeed,
  bounceWalls,
  collideElastic,
  thermostat,
  type Particle,
} from '@/features/simulations/engine/particles2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * States of Matter — one substance, one temperature slider, three behaviors.
 * Below the melting point particles vibrate around lattice sites; between
 * melting and boiling they tumble under gravity with loose cohesion; above
 * boiling they fly freely. Temperature changes apply live (no relaunch), so
 * students can watch melting and boiling happen.
 */

const WORLD_W = 100
const WORLD_H = 64
const GRID = 8 // 8×8 = 64 particles
const SPACING = 3.2

interface Substance {
  name: string
  melt: number
  boil: number
}

const SUBSTANCES: Record<string, Substance> = {
  water: { name: 'Water', melt: 273, boil: 373 },
  nitrogen: { name: 'Nitrogen', melt: 63, boil: 77 },
  oxygen: { name: 'Oxygen', melt: 54, boil: 90 },
}

type Phase = 'solid' | 'liquid' | 'gas'

interface LatticeParticle extends Particle {
  homeX: number
  homeY: number
}

interface MatterState {
  particles: LatticeParticle[]
}

type MatterParams = {
  temperature: number
  substance: string
  colorBySpeed: boolean
}

function phaseOf(temperature: number, substance: Substance): Phase {
  if (temperature < substance.melt) return 'solid'
  if (temperature < substance.boil) return 'liquid'
  return 'gas'
}

/** Thermal speed scale — arbitrary units tuned for a readable animation. */
function targetSpeed(temperature: number): number {
  return 14 * Math.sqrt(temperature / 300)
}

export default defineSimulation<MatterState, MatterParams>({
  id: 'states-of-matter',
  subjectId: 'chemistry',
  title: 'States of Matter',
  summary:
    'Heat a substance from frozen solid to boiling gas and watch its particles change behavior live.',
  description:
    'Drag the temperature through the melting and boiling points and watch the same 64 particles vibrate as a solid, tumble as a liquid, and fly as a gas.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'temperature',
      label: 'Temperature',
      min: 10,
      max: 500,
      step: 1,
      unit: 'K',
      defaultValue: 300,
    },
    {
      kind: 'select',
      id: 'substance',
      label: 'Substance',
      defaultValue: 'water',
      options: [
        { value: 'water', label: 'Water', description: 'Melts 273 K · boils 373 K' },
        { value: 'nitrogen', label: 'Nitrogen', description: 'Melts 63 K · boils 77 K' },
        { value: 'oxygen', label: 'Oxygen', description: 'Melts 54 K · boils 90 K' },
      ],
    },
    { kind: 'toggle', id: 'colorBySpeed', label: 'Color particles by speed', defaultValue: true },
  ],
  // Temperature/substance changes apply live — that IS the experiment.
  resetOnParamChange: false,

  init: () => {
    const particles: LatticeParticle[] = []
    const originX = WORLD_W / 2 - ((GRID - 1) * SPACING) / 2
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const homeX = originX + col * SPACING
        const homeY = 2 + row * SPACING
        particles.push({
          x: homeX,
          y: homeY,
          vx: 0,
          vy: 0,
          r: 1.3,
          m: 1,
          kind: 0,
          homeX,
          homeY,
        })
      }
    }
    return { particles }
  },

  step: (state, dt, params) => {
    const substance = SUBSTANCES[params.substance] ?? SUBSTANCES.water!
    const phase = phaseOf(params.temperature, substance)
    const speed = targetSpeed(params.temperature)

    for (const p of state.particles) {
      if (phase === 'solid') {
        // Spring back to the lattice site + damped thermal jitter.
        const k = 60
        p.vx += (p.homeX - p.x) * k * dt
        p.vy += (p.homeY - p.y) * k * dt
        p.vx *= 1 - 4 * dt
        p.vy *= 1 - 4 * dt
        p.vx += (Math.random() - 0.5) * speed * 14 * dt
        p.vy += (Math.random() - 0.5) * speed * 14 * dt
      } else if (phase === 'liquid') {
        // Gravity pools particles at the bottom; drag keeps motion lazy.
        p.vy -= 60 * dt
        p.vx *= 1 - 0.8 * dt
        p.vy *= 1 - 0.8 * dt
        p.vx += (Math.random() - 0.5) * speed * 10 * dt
        p.vy += (Math.random() - 0.5) * speed * 10 * dt
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      bounceWalls(p, WORLD_W, WORLD_H)
    }

    if (phase !== 'solid') {
      for (let i = 0; i < state.particles.length; i++) {
        for (let j = i + 1; j < state.particles.length; j++) {
          collideElastic(state.particles[i]!, state.particles[j]!)
        }
      }
    }
    if (phase === 'gas') thermostat(state.particles, speed, dt)

    return state
  },

  missions: [
    {
      id: 'ice',
      title: 'Freeze the water into ice',
      hint: 'Water freezes at 273 K (that is 0 °C). Bring the temperature below it.',
      check: (_s, p) => p.substance === 'water' && p.temperature < SUBSTANCES.water!.melt,
    },
    {
      id: 'boil-nitrogen',
      title: 'Boil liquid nitrogen',
      hint: 'Pick nitrogen. It boils at just 77 K — colder than any freezer!',
      check: (_s, p) => p.substance === 'nitrogen' && p.temperature >= SUBSTANCES.nitrogen!.boil,
    },
    {
      id: 'liquid-oxygen',
      title: 'Turn oxygen into a liquid',
      hint: 'Pick oxygen. It is a liquid only between 54 K and 90 K.',
      check: (_s, p) =>
        p.substance === 'oxygen' && phaseOf(p.temperature, SUBSTANCES.oxygen!) === 'liquid',
    },
  ],

  intro: {
    art: introArt,
    hook: 'Can you melt ice and boil water?',
    steps: [
      { target: 'param:temperature', text: 'Heat it up and watch the particles.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<MatterState, MatterParams>({
    draw(ctx, view, state, params) {
      const substance = SUBSTANCES[params.substance] ?? SUBSTANCES.water!
      const phase = phaseOf(params.temperature, substance)
      const fit = fitWorld(view, WORLD_W, WORLD_H, 28)
      const line = themeColor('--line')
      const accent = themeColor('--accent')
      const faint = themeColor('--ink-faint')
      const ink = themeColor('--ink')

      // Container
      ctx.strokeStyle = line
      ctx.lineWidth = 1.5
      ctx.strokeRect(fit.toX(0), fit.toY(WORLD_H), WORLD_W * fit.scale, WORLD_H * fit.scale)

      // Particles — optionally colored blue (slow) → red (fast)
      const maxSpeed = targetSpeed(500) * 1.4
      for (const p of state.particles) {
        if (params.colorBySpeed) {
          const t = Math.min(Math.hypot(p.vx, p.vy) / maxSpeed, 1)
          ctx.fillStyle = `oklch(${0.72 - t * 0.08} ${0.12 + t * 0.1} ${255 - t * 230})`
        } else {
          ctx.fillStyle = accent
        }
        ctx.beginPath()
        ctx.arc(fit.toX(p.x), fit.toY(p.y), p.r * fit.scale, 0, Math.PI * 2)
        ctx.fill()
      }

      // Readout
      ctx.fillStyle = ink
      ctx.font = '600 14px Andika, sans-serif'
      ctx.textAlign = 'left'
      const label = phase.charAt(0).toUpperCase() + phase.slice(1)
      ctx.fillText(`${substance.name} — ${label}`, fit.toX(0), fit.toY(WORLD_H) - 12)
      ctx.fillStyle = faint
      ctx.font = '12px Andika, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(
        `${params.temperature} K · melts ${substance.melt} K · boils ${substance.boil} K`,
        fit.toX(WORLD_W),
        fit.toY(WORLD_H) - 12,
      )
    },
  }),

  formula: {
    name: 'Average kinetic energy',
    formula: (
      <span>
        E<sub>k</sub> = (3/2)&thinsp;k<sub>B</sub>T
      </span>
    ),
    description:
      'Temperature is not a substance — it is a measure of the average kinetic energy of particles. Heating never changes what the particles are, only how violently they move.',
    variables: [
      { symbol: <span>E&#8342;</span>, name: 'Average kinetic energy', unit: 'J' },
      { symbol: <span>k&#8320;</span>, name: 'Boltzmann constant', unit: 'J/K' },
      { symbol: 'T', name: 'Absolute temperature', unit: 'K' },
    ],
  },

  explanation: (
    <>
      <p>
        The particles never change — <strong>only their energy does</strong>. In a solid they have
        too little energy to escape their neighbors, so they vibrate in place around fixed lattice
        positions.
      </p>
      <p>
        Past the melting point, particles can slide over one another but still cling together: the
        substance flows and pools at the bottom. Past the boiling point they break free entirely and
        fill the whole container.
      </p>
      <p>
        Switch the substance to nitrogen and cool below 77 K — the same story, just at temperatures
        where our air becomes a liquid.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Discussion prompts:</strong> Why does the gas fill the whole box but the liquid does
        not? What happens to particle speed (watch the colors) at the exact moment of melting?
      </p>
      <p>
        <strong>Common misconception:</strong> students often think particles themselves expand or
        soften when heated. Point out the particle size never changes — only spacing and speed do.
      </p>
      <p>
        <strong>Extension:</strong> this model omits the latent heat plateau — in reality
        temperature stalls during a phase change while energy breaks bonds. Ask students what is
        missing.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'solid-motion',
      prompt: 'Particles in a solid are…',
      options: [
        'Completely stationary',
        'Vibrating around fixed positions',
        'Sliding past each other freely',
        'Moving randomly through all available space',
      ],
      correctIndex: 1,
      explanation:
        'Even in a solid, particles constantly vibrate — they just lack the energy to leave their lattice positions. Only at absolute zero would motion (classically) stop.',
    },
    {
      id: 'boiling-particles',
      prompt: 'When water boils, the water molecules themselves…',
      options: [
        'Break apart into hydrogen and oxygen',
        'Get bigger as they absorb heat',
        'Stay exactly the same, but move fast enough to escape each other',
        'Become lighter',
      ],
      correctIndex: 2,
      explanation:
        'Boiling is a physical change: the H₂O molecules are untouched. They simply gain enough kinetic energy to overcome the attractions holding them together.',
    },
    {
      id: 'gas-spacing',
      prompt: 'Compared to a liquid, the particles of a gas are…',
      options: [
        'Much farther apart and faster',
        'Closer together and faster',
        'Farther apart but slower',
        'The same distance apart',
      ],
      correctIndex: 0,
      explanation:
        'Gas particles have broken free of each other: they move quickly and spread out to fill whatever space is available.',
    },
  ],

  graphs: [
    {
      id: 'avg-speed',
      title: 'Average particle speed',
      description: 'Watch it jump at each phase change.',
      xLabel: 'time (s)',
      yLabel: 'speed (arb. units)',
      series: [
        {
          id: 'speed',
          label: 'Average speed',
          sample: (state, time) => ({ x: time, y: averageSpeed(state.particles) }),
        },
      ],
    },
  ],
})
