import sunArt from '@/assets/art/sun.svg?raw'
import seedlingArt from '@/assets/art/seedling.svg?raw'
import { createSvgRenderer, type SvgContext } from '@/features/simulations/engine/svg'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Photosynthesis — a leaf driven by a limiting-factors rate model. Light, CO₂,
 * and temperature each cap the reaction rate; the slowest wins. The animated
 * streams (light in, CO₂ in, water up, O₂ out) speed up and thin out with the
 * computed rate, and the graph plots O₂ output live.
 */

interface PhotoState {
  rate: number
  glucose: number
}

type PhotoParams = {
  light: number
  co2: number
  temperature: number
}

interface Stream {
  dots: SVGCircleElement[]
  path: Array<[number, number]>
  speed: number
}

/** Individual 0–1 factors; the reaction runs at the minimum of the three. */
export function factors(params: PhotoParams) {
  const lightF = Math.min(1, (params.light / 100) * 1.35)
  const co2F = Math.min(1, (params.co2 / 100) * 1.35)
  // Enzyme-controlled: slow but nonzero when cold, peaks near 28 °C, then
  // falls steeply as enzymes denature toward 45 °C (asymmetric, like real curves).
  const dT = params.temperature - 28
  const tempF = Math.max(0, 1 - (dT / (dT < 0 ? 30 : 17)) ** 2)
  return { lightF, co2F, tempF }
}

export function computeRate(params: PhotoParams): number {
  const { lightF, co2F, tempF } = factors(params)
  return Math.min(lightF, co2F) * tempF
}

function limitingFactor(params: PhotoParams): string {
  const { lightF, co2F, tempF } = factors(params)
  const min = Math.min(lightF, co2F, tempF)
  if (min === tempF) return 'temperature'
  if (min === lightF) return 'light'
  return 'CO₂'
}

function makeStream(
  ctx: SvgContext,
  count: number,
  color: string,
  path: Array<[number, number]>,
  speed: number,
): Stream {
  const dots = Array.from({ length: count }, () =>
    ctx.el('circle', { cx: -10, cy: -10, r: 2, style: `fill:${color}` }),
  )
  return { dots, path, speed }
}

function sample(path: Array<[number, number]>, s: number): [number, number] {
  const clamped = ((s % 1) + 1) % 1
  const scaled = clamped * (path.length - 1)
  const i = Math.floor(scaled)
  const f = scaled - i
  const a = path[i]!
  const b = path[Math.min(i + 1, path.length - 1)]!
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}

export default defineSimulation<PhotoState, PhotoParams>({
  id: 'photosynthesis',
  subjectId: 'biology',
  title: 'Photosynthesis',
  summary:
    'Adjust light, CO₂, and temperature and watch a leaf convert them into glucose and oxygen — rate set by the limiting factor.',
  description:
    'A working leaf: light, carbon dioxide, and temperature each limit the rate of photosynthesis. Tune the sliders, find the limiting factor, and watch oxygen output respond live.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'light',
      label: 'Light intensity',
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      defaultValue: 70,
    },
    {
      kind: 'slider',
      id: 'co2',
      label: 'CO₂ concentration',
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      defaultValue: 60,
    },
    {
      kind: 'slider',
      id: 'temperature',
      label: 'Temperature',
      min: 0,
      max: 45,
      step: 1,
      unit: '°C',
      defaultValue: 25,
    },
  ],
  resetOnParamChange: false,

  init: (params) => ({ rate: computeRate(params), glucose: 0 }),
  step: (state, dt, params) => {
    const rate = computeRate(params)
    return { rate, glucose: state.glucose + rate * dt }
  },

  missions: [
    {
      id: 'light-limited',
      title: 'Make light the thing that slows the leaf down',
      hint: 'Turn the light down until it runs out before the CO₂ does.',
      check: (_s, p) => limitingFactor(p) === 'light' && computeRate(p) > 0,
    },
    {
      id: 'full-speed',
      title: 'Run the leaf at full speed (95%+)',
      hint: 'Give it plenty of light AND CO₂, and keep it warm but not hot (about 28 °C).',
      check: (_s, p) => computeRate(p) >= 0.95,
    },
    {
      id: 'overheat',
      title: 'Overheat the leaf until it stops',
      hint: 'Enzymes break when it gets too hot. Push the temperature all the way up.',
      check: (_s, p) => p.temperature >= 40 && computeRate(p) === 0,
    },
  ],

  intro: {
    art: seedlingArt,
    hook: 'Feed a leaf with sunlight!',
    steps: [
      { target: 'param:light', text: 'Turn the light up or down.', doIt: true },
      {
        target: 'stage',
        text: 'The slowest ingredient sets the speed — it is named at the bottom.',
      },
    ],
  },

  createRenderer: createSvgRenderer<PhotoState, PhotoParams>({
    viewBox: [0, 0, 130, 100],

    build(ctx) {
      ctx.setParts([
        {
          id: 'sun',
          label: 'Light energy',
          description:
            'Photons excite chlorophyll, powering the reaction. More light means a faster rate — until another factor becomes limiting.',
        },
        {
          id: 'leaf',
          label: 'Leaf & chloroplasts',
          description:
            'Chloroplasts inside leaf cells hold chlorophyll, the green pigment that captures light.',
        },
        {
          id: 'stomata',
          label: 'Stomata',
          description:
            'Tiny pores on the leaf underside let CO₂ in and O₂ out; guard cells open and close them.',
        },
        {
          id: 'xylem',
          label: 'Xylem (water)',
          description:
            'Water absorbed by the roots travels up the stem through xylem vessels to the leaf.',
        },
        {
          id: 'oxygen',
          label: 'Oxygen out',
          description:
            'Oxygen is the by-product of splitting water. It diffuses out through the stomata.',
        },
      ])

      // The Sun (vector art)
      const sun = ctx.el('g', { 'data-part': 'sun' })
      ctx.art(sunArt, { x: 3, y: 5, width: 30, height: 30 }, sun)

      // Leaf blade
      ctx.el('ellipse', {
        'data-part': 'leaf',
        cx: 74,
        cy: 44,
        rx: 36,
        ry: 22,
        style: 'fill:#43a047;stroke:#111;stroke-width:2px;vector-effect:non-scaling-stroke',
      })
      ctx.el('path', { d: 'M40 44 H110', style: 'stroke:#2e7d32;stroke-width:1.5;fill:none' })
      for (let i = -2; i <= 2; i++) {
        ctx.el('path', {
          d: `M74 44 q10 ${i * 5} 26 ${i * 6}`,
          style: 'stroke:#2e7d32;stroke-width:0.8;fill:none',
        })
        ctx.el('path', {
          d: `M74 44 q-10 ${i * 5} -26 ${i * 6}`,
          style: 'stroke:#2e7d32;stroke-width:0.8;fill:none',
        })
      }

      // Stem + roots (xylem)
      ctx.el('rect', {
        'data-part': 'xylem',
        x: 71,
        y: 60,
        width: 6,
        height: 34,
        style: 'fill:#6d4c41',
      })
      ctx.el('path', {
        'data-part': 'xylem',
        d: 'M74 94 q-8 2 -12 6 M74 94 q8 2 12 6 M74 94 v6',
        style: 'stroke:#6d4c41;stroke-width:2;fill:none;stroke-linecap:round',
      })

      // Stomata on the leaf underside
      for (const sx of [58, 74, 90]) {
        ctx.el('ellipse', {
          'data-part': 'stomata',
          cx: sx,
          cy: 64,
          rx: 3,
          ry: 1.6,
          style: 'fill:#1b5e20',
        })
      }

      // Streams
      ctx.data.light = makeStream(
        ctx,
        8,
        '#ffe082',
        [
          [26, 26],
          [74, 44],
        ],
        0.7,
      )
      ctx.data.co2 = makeStream(
        ctx,
        8,
        '#90a4ae',
        [
          [128, 78],
          [96, 66],
          [82, 60],
        ],
        0.4,
      )
      ctx.data.water = makeStream(
        ctx,
        8,
        '#42a5f5',
        [
          [74, 98],
          [74, 60],
          [74, 46],
        ],
        0.5,
      )
      ctx.data.oxygen = makeStream(
        ctx,
        8,
        '#66bb6a',
        [
          [66, 60],
          [50, 40],
          [40, 24],
        ],
        0.5,
      )

      // Readouts
      ctx.data.rateText = ctx.text('', {
        x: 4,
        y: 92,
        style: 'fill:var(--ink);font:600 5px Andika,sans-serif',
      })
      ctx.data.limitText = ctx.text('', {
        x: 4,
        y: 98,
        style: 'fill:var(--ink-muted);font:400 4.2px Andika,sans-serif',
      })
    },

    update(ctx, state, params, time) {
      const rate = state.rate
      const streams: Array<[string, string]> = [
        ['light', 'light'],
        ['co2', 'co2'],
        ['water', 'water'],
        ['oxygen', 'oxygen'],
      ]
      for (const [key] of streams) {
        const stream = ctx.data[key] as Stream | undefined
        if (!stream) continue
        stream.dots.forEach((dot, i) => {
          const active = i / stream.dots.length < rate + 0.05
          if (!active) {
            dot.style.opacity = '0'
            return
          }
          dot.style.opacity = '0.9'
          const phase = time * stream.speed * (0.4 + rate) + i / stream.dots.length
          const [x, y] = sample(stream.path, phase)
          dot.setAttribute('cx', x.toFixed(2))
          dot.setAttribute('cy', y.toFixed(2))
        })
      }
      const rateText = ctx.data.rateText as SVGTextElement | undefined
      if (rateText)
        rateText.textContent = `Rate: ${(rate * 100).toFixed(0)}%  ·  glucose ${state.glucose.toFixed(1)}`
      const limitText = ctx.data.limitText as SVGTextElement | undefined
      if (limitText) limitText.textContent = `Limiting factor: ${limitingFactor(params)}`
    },
  }),

  formula: {
    name: 'Photosynthesis equation',
    formula: (
      <span>
        6&thinsp;CO<sub>2</sub> + 6&thinsp;H<sub>2</sub>O
        <span style={{ opacity: 0.6 }}> —light→ </span>C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> +
        6&thinsp;O<sub>2</sub>
      </span>
    ),
    description:
      'Using light energy, a plant combines carbon dioxide and water into glucose (stored energy) and oxygen (released as waste).',
    variables: [
      { symbol: <span>CO₂</span>, name: 'Carbon dioxide (from air)' },
      { symbol: <span>H₂O</span>, name: 'Water (from roots)' },
      { symbol: <span>C₆H₁₂O₆</span>, name: 'Glucose (stored energy)' },
      { symbol: <span>O₂</span>, name: 'Oxygen (by-product)' },
    ],
  },

  explanation: (
    <>
      <p>
        Photosynthesis is powered by three inputs —{' '}
        <strong>light, carbon dioxide, and warmth</strong> — but the rate is set by whichever is in
        shortest supply. This is the <strong>law of limiting factors</strong>.
      </p>
      <p>
        Raise light while CO₂ stays low and the rate barely moves: CO₂ is limiting. Now raise CO₂
        and the rate jumps. Temperature helps until it gets too hot — around 40 °C the enzymes
        denature and the rate collapses.
      </p>
      <p>
        The readout names the current limiting factor; the graph tracks oxygen output as you
        experiment.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Classic experiment:</strong> this mirrors the pondweed/bubble-counting lab. Ask
        students to hold two factors high and vary the third to isolate its effect.
      </p>
      <p>
        <strong>Temperature curve:</strong> unlike light and CO₂, temperature does not plateau — it
        peaks and then falls. Ask why (enzyme denaturation), linking to the reaction-rate ideas from
        chemistry.
      </p>
      <p>
        <strong>Watch for:</strong> at 0% light or 0% CO₂ the rate is zero no matter what else is
        set — a clear demonstration that all inputs are required. Near 0 °C the rate is slow but not
        zero: cold enzymes still work, just sluggishly.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'products',
      prompt: 'What are the products of photosynthesis?',
      options: [
        'Carbon dioxide and water',
        'Glucose and oxygen',
        'Oxygen and water',
        'Glucose and carbon dioxide',
      ],
      correctIndex: 1,
      explanation:
        'CO₂ and water are the reactants; glucose (stored chemical energy) and oxygen are the products.',
    },
    {
      id: 'limiting',
      prompt:
        'Light is high and temperature is ideal, but CO₂ is very low. The rate is limited by…',
      options: ['Light', 'Temperature', 'Carbon dioxide', 'Water only'],
      correctIndex: 2,
      explanation:
        'The rate is capped by the input in shortest supply. Here that is CO₂, so raising light does little until CO₂ increases.',
    },
    {
      id: 'temperature',
      prompt: 'Why does the rate fall at very high temperatures?',
      options: [
        'The plant runs out of light',
        'Enzymes denature and stop working',
        'Water freezes',
        'CO₂ becomes solid',
      ],
      correctIndex: 1,
      explanation:
        'Photosynthesis relies on enzymes. Above roughly 40 °C they lose their shape (denature), so the rate drops sharply.',
    },
  ],

  graphs: [
    {
      id: 'output',
      title: 'Oxygen output rate',
      description: 'Change a slider and watch the rate jump or fall.',
      xLabel: 'time (s)',
      yLabel: 'rate (%)',
      series: [
        {
          id: 'rate',
          label: 'O₂ rate',
          color: '#43a047',
          sample: (state: PhotoState, time) => ({ x: time, y: state.rate * 100 }),
        },
      ],
    },
  ],
})
