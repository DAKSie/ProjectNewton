import introArt from '@/assets/art/balloon.svg?raw'
import { createCanvas2DRenderer, fitWorld } from '@/features/simulations/engine/canvas2d'
import {
  bounceWalls,
  collideElastic,
  spawnParticles,
  thermostat,
  type Particle,
} from '@/features/simulations/engine/particles2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Gas Laws — particles in a box with a movable piston. Pressure is genuinely
 * MEASURED from wall-collision impulses and plotted against the ideal-gas
 * prediction P = NkT/A (2D), so students watch a noisy experiment converge on
 * the smooth law. Every parameter applies live: squeeze the piston and the
 * pressure responds immediately.
 */

const WORLD_W = 100
const WORLD_H = 60

interface GasState {
  particles: Particle[]
  /** Exponentially smoothed measured pressure (impulse per time per length). */
  pressure: number
  /** Ideal-law prediction for the current parameters (kept for the graph). */
  ideal: number
  impulseAccumulator: number
  accumulatorTime: number
}

type GasParams = {
  temperature: number
  volume: number
  count: number
}

/** v_rms in sim units for a given temperature; defines the sim's "k_B". */
function rmsSpeed(temperature: number): number {
  return 20 * Math.sqrt(temperature / 300)
}

/** Sim-unit temperature such that P·A = N·T_sim holds in 2D. */
function simTemperature(temperature: number): number {
  return rmsSpeed(temperature) ** 2 / 2
}

function boxWidth(volumePercent: number): number {
  return (WORLD_W * volumePercent) / 100
}

function idealPressure(params: GasParams): number {
  const area = boxWidth(params.volume) * WORLD_H
  return (params.count * simTemperature(params.temperature)) / area
}

/** Pressure at the default settings (300 K, 70%, 40 particles), the missions' baseline. */
const START_PRESSURE = idealPressure({ temperature: 300, volume: 70, count: 40 })

export default defineSimulation<GasState, GasParams>({
  id: 'gas-laws',
  subjectId: 'chemistry',
  title: 'Gas Laws',
  summary:
    'Squeeze a gas with a piston, heat it, add molecules — and watch measured pressure track PV = nRT live.',
  description:
    'The pressure gauge here is real: it counts particle impacts on the walls. Move the piston, heat the gas, or add particles, and watch the measurement chase the ideal gas law.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'temperature',
      label: 'Temperature',
      min: 50,
      max: 600,
      step: 5,
      unit: 'K',
      defaultValue: 300,
    },
    {
      kind: 'slider',
      id: 'volume',
      label: 'Volume (piston)',
      min: 30,
      max: 100,
      step: 1,
      unit: '%',
      defaultValue: 70,
    },
    {
      kind: 'slider',
      id: 'count',
      label: 'Gas particles',
      min: 10,
      max: 100,
      step: 1,
      defaultValue: 40,
    },
  ],
  // Everything applies live — the runner never needs to relaunch this one.
  resetOnParamChange: false,

  init: (params) => ({
    particles: spawnParticles(
      params.count,
      boxWidth(params.volume),
      WORLD_H,
      rmsSpeed(params.temperature),
      {
        r: 1.1,
      },
    ),
    pressure: idealPressure(params),
    ideal: idealPressure(params),
    impulseAccumulator: 0,
    accumulatorTime: 0,
  }),

  step: (state, dt, params) => {
    const width = boxWidth(params.volume)
    const { particles } = state

    // Live particle-count changes: spawn newcomers, evaporate the excess.
    if (particles.length < params.count) {
      particles.push(
        ...spawnParticles(
          params.count - particles.length,
          width,
          WORLD_H,
          rmsSpeed(params.temperature),
          {
            r: 1.1,
          },
        ),
      )
    } else if (particles.length > params.count) {
      particles.length = params.count
    }

    let impulse = 0
    for (const p of particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      impulse += bounceWalls(p, width, WORLD_H)
    }
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        collideElastic(particles[i]!, particles[j]!)
      }
    }
    thermostat(particles, rmsSpeed(params.temperature) * Math.sqrt(Math.PI / 4), dt, 1.5)

    state.ideal = idealPressure(params)

    // Measured pressure = impulse / (time × wall length), smoothed in windows.
    state.impulseAccumulator += impulse
    state.accumulatorTime += dt
    if (state.accumulatorTime >= 0.1) {
      const perimeter = 2 * (width + WORLD_H)
      const instant = state.impulseAccumulator / (state.accumulatorTime * perimeter)
      state.pressure += (instant - state.pressure) * 0.25
      state.impulseAccumulator = 0
      state.accumulatorTime = 0
    }
    return state
  },

  missions: [
    {
      id: 'squeeze',
      title: 'Squeeze the gas into half the space',
      hint: 'Push the piston in: bring the volume from 70% down to 35% or less.',
      check: (_s, p) => p.volume <= 35,
    },
    {
      id: 'double',
      title: 'Double the pressure',
      hint: 'Squeeze it, heat it, or add particles — any of them makes more wall hits.',
      check: (s) => s.ideal >= 2 * START_PRESSURE,
    },
    {
      id: 'charles',
      title: 'Heat it to 400 K but keep the pressure the same',
      hint: 'Hot gas pushes harder. Give it more room (volume) so the pushes spread out.',
      check: (s, p) =>
        p.temperature >= 400 && Math.abs(s.ideal - START_PRESSURE) / START_PRESSURE <= 0.06,
    },
  ],

  intro: {
    art: introArt,
    hook: 'What makes a gas push?',
    steps: [
      { target: 'param:volume', text: 'Squeeze the gas with the piston.', doIt: true },
      { target: 'stage', text: 'Every bump on the walls is pressure — the gauge counts them.' },
    ],
  },

  createRenderer: createCanvas2DRenderer<GasState, GasParams>({
    draw(ctx, view, state, params) {
      const fit = fitWorld(view, WORLD_W, WORLD_H, 30)
      const line = themeColor('--line')
      const accent = themeColor('--accent')
      const ink = themeColor('--ink')
      const faint = themeColor('--ink-faint')
      const width = boxWidth(params.volume)

      // Chamber
      ctx.strokeStyle = line
      ctx.lineWidth = 1.5
      ctx.strokeRect(fit.toX(0), fit.toY(WORLD_H), WORLD_W * fit.scale, WORLD_H * fit.scale)

      // Piston at the right edge of the active volume
      const pistonX = fit.toX(width)
      ctx.fillStyle = line
      ctx.fillRect(pistonX, fit.toY(WORLD_H), 6, WORLD_H * fit.scale)
      ctx.fillStyle = faint
      ctx.fillRect(pistonX + 6, fit.toY(WORLD_H / 2) - 3, fit.toX(WORLD_W) - pistonX - 6, 6)

      // Particles
      ctx.fillStyle = accent
      for (const p of state.particles) {
        ctx.beginPath()
        ctx.arc(fit.toX(p.x), fit.toY(p.y), p.r * fit.scale, 0, Math.PI * 2)
        ctx.fill()
      }

      // Readouts
      ctx.font = '600 13px Andika, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.fillText(`P measured: ${state.pressure.toFixed(1)}`, fit.toX(0), fit.toY(WORLD_H) - 12)
      ctx.fillStyle = faint
      ctx.fillText(
        `P ideal: ${idealPressure(params).toFixed(1)} · N ${state.particles.length} · T ${params.temperature} K`,
        fit.toX(0) + 150,
        fit.toY(WORLD_H) - 12,
      )
    },
  }),

  formula: {
    name: 'Ideal gas law',
    formula: <span>PV = nRT</span>,
    description:
      'Pressure × volume scales with amount × temperature. Halve the volume at constant T (Boyle) and P doubles; double T at constant V (Gay-Lussac) and P doubles.',
    variables: [
      { symbol: 'P', name: 'Pressure', unit: 'Pa' },
      { symbol: 'V', name: 'Volume', unit: 'm³' },
      { symbol: 'n', name: 'Amount of gas', unit: 'mol' },
      { symbol: 'R', name: 'Gas constant', unit: 'J/(mol·K)' },
      { symbol: 'T', name: 'Absolute temperature', unit: 'K' },
    ],
  },

  explanation: (
    <>
      <p>
        Gas pressure is nothing more than <strong>particles drumming on the walls</strong>. The
        gauge in this simulation literally counts those impacts — no formula is used to produce the
        measured value.
      </p>
      <p>
        Push the piston in and the same particles hit the walls more often: pressure rises (Boyle's
        law). Heat the gas and each impact is harder and more frequent: pressure rises again
        (Gay-Lussac's law). Add particles and there are simply more drummers.
      </p>
      <p>
        The measured line is noisy because pressure is statistical — with only ~40 particles the
        fluctuations are visible. Real gases have 10²³, which is why lab gauges look steady.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Boyle's law check:</strong> at fixed temperature, record measured P at 100%, 50%,
        and 33% volume — students should find P roughly ×1, ×2, ×3.
      </p>
      <p>
        <strong>Statistical insight:</strong> reduce the particle count to 10 and the gauge gets
        wild; raise it to 100 and it steadies. This is the cleanest classroom demonstration of why
        macroscopic laws emerge from microscopic chaos.
      </p>
      <p>
        <strong>Note:</strong> this is a 2D gas, so the “ideal” line uses the 2D analogue P·A =
        N·k·T. The scaling behavior — which is the point — is identical.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'pressure-origin',
      prompt: 'Gas pressure on a container wall is caused by…',
      options: [
        'The weight of the gas pressing down',
        'Countless particle collisions with the wall',
        'Chemical reactions with the wall',
        'Particles repelling each other',
      ],
      correctIndex: 1,
      explanation:
        'Each collision transfers a tiny impulse to the wall. Billions of collisions per second average into the steady push we call pressure.',
    },
    {
      id: 'boyle',
      prompt: 'At constant temperature, halving the volume of a gas makes its pressure…',
      options: ['Half as large', 'Unchanged', 'Twice as large', 'Four times as large'],
      correctIndex: 2,
      explanation:
        'Boyle\u2019s law: P and V are inversely proportional at fixed T. Same particles, half the space, twice the wall-collision rate.',
    },
    {
      id: 'kelvin',
      prompt: 'Why do the gas laws require temperature in kelvin rather than °C?',
      options: [
        'Kelvin degrees are smaller',
        'Because 0 K means zero particle kinetic energy, so T is proportional to energy',
        'It is only a European convention',
        'Celsius cannot measure gases',
      ],
      correctIndex: 1,
      explanation:
        'The laws are proportionalities through the origin: doubling T must mean doubling average kinetic energy. Only an absolute scale, starting where motion stops, makes that true.',
    },
  ],

  graphs: [
    {
      id: 'pressure',
      title: 'Pressure: measured vs. ideal',
      description: 'The noisy measurement hugs the smooth law.',
      xLabel: 'time (s)',
      yLabel: 'pressure (sim units)',
      series: [
        {
          id: 'measured',
          label: 'Measured',
          sample: (state, time) => ({ x: time, y: state.pressure }),
        },
        {
          id: 'ideal',
          label: 'Ideal (NkT/A)',
          color: 'var(--chart-2)',
          sample: (state, time) => ({ x: time, y: state.ideal }),
        },
      ],
    },
  ],
})
