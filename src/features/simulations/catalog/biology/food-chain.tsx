import { createSvgRenderer } from '@/features/simulations/engine/svg'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Food Chain — two ideas in one: the energy pyramid (the ~10% rule, shown as
 * a static hoverable diagram) and predator–prey population dynamics (a live
 * Lotka–Volterra model of rabbits and foxes). The graph reveals the classic
 * out-of-phase oscillation the numbers alone can't show.
 */

interface EcoState {
  prey: number
  pred: number
}

type EcoParams = {
  preyGrowth: number
  predation: number
  initialFoxes: number
}

const PRED_DEATH = 0.6
const PRED_EFFICIENCY = 0.6 // fraction of predation coeff that becomes predator births

function derivatives(prey: number, pred: number, params: EcoParams) {
  const b = params.predation / 100
  const d = b * PRED_EFFICIENCY
  return {
    dPrey: params.preyGrowth * prey - b * prey * pred,
    dPred: -PRED_DEATH * pred + d * prey * pred,
  }
}

export default defineSimulation<EcoState, EcoParams>({
  id: 'food-chain',
  subjectId: 'biology',
  title: 'Food Chain',
  summary:
    'Explore the 10% energy rule and watch a rabbit–fox population cycle rise and crash in a live predator–prey model.',
  description:
    'Two views of energy in an ecosystem: a trophic pyramid showing how little energy passes up each level, and a living Lotka–Volterra model where rabbit and fox populations chase each other.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'preyGrowth',
      label: 'Rabbit birth rate',
      min: 0.2,
      max: 1.5,
      step: 0.05,
      defaultValue: 0.8,
    },
    {
      kind: 'slider',
      id: 'predation',
      label: 'Predation rate',
      min: 1,
      max: 8,
      step: 0.5,
      unit: '×10⁻²',
      defaultValue: 4,
    },
    {
      kind: 'slider',
      id: 'initialFoxes',
      label: 'Starting foxes',
      min: 2,
      max: 20,
      step: 1,
      defaultValue: 9,
    },
  ],
  resetOnParamChange: true,

  init: (params) => ({ prey: 40, pred: params.initialFoxes }),
  step: (state, dt, params) => {
    // Midpoint (RK2) integration keeps the closed orbit from drifting.
    const k1 = derivatives(state.prey, state.pred, params)
    const midPrey = state.prey + k1.dPrey * (dt / 2)
    const midPred = state.pred + k1.dPred * (dt / 2)
    const k2 = derivatives(midPrey, midPred, params)
    const prey = Math.max(0, Math.min(500, state.prey + k2.dPrey * dt))
    const pred = Math.max(0, Math.min(500, state.pred + k2.dPred * dt))
    return { prey, pred }
  },

  createRenderer: createSvgRenderer<EcoState, EcoParams>({
    viewBox: [0, 0, 130, 100],
    hint: 'Scroll zoom · drag pan · hover levels',

    build(ctx) {
      ctx.setParts([
        {
          id: 'producers',
          label: 'Producers (grass)',
          description:
            'The first trophic level. Plants capture sunlight and store it as chemical energy — the foundation of every food chain.',
        },
        {
          id: 'primary',
          label: 'Primary consumers (rabbits)',
          description:
            'Herbivores. They receive only about 10% of the energy stored in the plants they eat — the rest is lost as heat and movement.',
        },
        {
          id: 'secondary',
          label: 'Secondary consumers (foxes)',
          description:
            'Carnivores. Again only ~10% of energy passes up, which is why top predators are always far fewer than their prey.',
        },
        {
          id: 'sun',
          label: 'The Sun',
          description:
            'The ultimate energy source. Plants convert roughly 1% of the sunlight they receive into stored energy.',
        },
      ])

      // ---- Energy pyramid (left) ----
      const levels: Array<[string, number, number, string, string]> = [
        ['producers', 74, 90, '#2e9e44', '100% energy'],
        ['primary', 56, 74, '#c98a3a', '~10%'],
        ['secondary', 38, 56, '#d64550', '~1%'],
      ]
      const cx = 30
      levels.forEach(([id, top, bottom, color, label], idx) => {
        const halfTop = 26 - idx * 8
        const halfBottom = 26 - (idx - 1) * 8 - 8
        const wTop = idx === levels.length - 1 ? 6 : halfTop
        const wBottom = halfBottom
        ctx.el('polygon', {
          'data-part': id,
          points: `${cx - wBottom},${bottom} ${cx + wBottom},${bottom} ${cx + wTop},${top} ${cx - wTop},${top}`,
          style: `fill:${color}`,
        })
        ctx.text(label, {
          x: cx,
          y: (top + bottom) / 2 + 1.5,
          'text-anchor': 'middle',
          style: 'fill:#ffffff;font:600 4px Inter,sans-serif',
        })
      })
      ctx.el('circle', { 'data-part': 'sun', cx: 12, cy: 14, r: 8, style: 'fill:#ffca28' })
      ctx.el('path', { d: 'M18 20 L28 34', style: 'stroke:#ffca28;stroke-width:1.5;fill:none' })
      ctx.text('Energy pyramid', {
        x: cx,
        y: 98,
        'text-anchor': 'middle',
        style: 'fill:var(--ink-muted);font:600 4px Inter,sans-serif',
      })

      // ---- Live population scene (right) ----
      const rabbit = ctx.el('circle', {
        'data-part': 'primary',
        cx: 84,
        cy: 62,
        r: 10,
        style: 'fill:#c98a3a',
      })
      const fox = ctx.el('circle', {
        'data-part': 'secondary',
        cx: 110,
        cy: 40,
        r: 8,
        style: 'fill:#d64550',
      })
      ctx.el('circle', { 'data-part': 'producers', cx: 84, cy: 88, r: 8, style: 'fill:#2e9e44' })
      ctx.text('grass', {
        x: 84,
        y: 89,
        'text-anchor': 'middle',
        style: 'fill:#fff;font:600 3.5px Inter,sans-serif',
      })
      // Food-chain arrows (energy flows up the chain).
      ctx.el('path', {
        d: 'M84 80 L84 73 M81 76 L84 72 L87 76',
        style: 'stroke:var(--ink-faint);stroke-width:1;fill:none;stroke-linecap:round',
      })
      ctx.el('path', {
        d: 'M92 58 L102 45 M98 45 L102 44 L102 49',
        style: 'stroke:var(--ink-faint);stroke-width:1;fill:none;stroke-linecap:round',
      })

      const rabbitText = ctx.text('', {
        x: 84,
        y: 46,
        'text-anchor': 'middle',
        style: 'fill:var(--ink);font:600 4px Inter,sans-serif',
      })
      const foxText = ctx.text('', {
        x: 110,
        y: 26,
        'text-anchor': 'middle',
        style: 'fill:var(--ink);font:600 4px Inter,sans-serif',
      })

      ctx.data.rabbit = rabbit
      ctx.data.fox = fox
      ctx.data.rabbitText = rabbitText
      ctx.data.foxText = foxText
    },

    update(ctx, state) {
      const rabbit = ctx.data.rabbit as SVGCircleElement | undefined
      const fox = ctx.data.fox as SVGCircleElement | undefined
      if (rabbit) rabbit.setAttribute('r', (4 + Math.sqrt(state.prey) * 1.4).toFixed(2))
      if (fox) fox.setAttribute('r', (3 + Math.sqrt(state.pred) * 1.4).toFixed(2))
      const rabbitText = ctx.data.rabbitText as SVGTextElement | undefined
      const foxText = ctx.data.foxText as SVGTextElement | undefined
      if (rabbitText) rabbitText.textContent = `${Math.round(state.prey)} rabbits`
      if (foxText) foxText.textContent = `${Math.round(state.pred)} foxes`
    },
  }),

  formula: {
    name: 'Ten percent law',
    formula: <span>E&#8345;&#8330;&#8321; ≈ 0.1 × E&#8345;</span>,
    description:
      'Only about 10% of the energy at one trophic level is passed to the next. The other 90% is lost as heat, movement, and undigested matter — which is why food chains rarely exceed four or five links.',
    variables: [
      { symbol: <span>E&#8345;</span>, name: 'Energy at a trophic level' },
      { symbol: <span>E&#8345;&#8330;&#8321;</span>, name: 'Energy at the next level up' },
    ],
  },

  explanation: (
    <>
      <p>
        Energy enters an ecosystem as sunlight and flows <strong>one way</strong>: producers →
        herbivores → carnivores. At each step roughly <strong>90% is lost</strong>, so each level
        supports far less life than the one below — the shape of the energy pyramid.
      </p>
      <p>
        Populations are linked in a feedback loop. When rabbits are plentiful, foxes feast and
        multiply; the growing fox population then eats rabbits faster than they breed, so rabbits
        crash; with little food the foxes starve, and rabbits recover. The result is the endless{' '}
        <strong>out-of-phase oscillation</strong> in the graph.
      </p>
      <p>Change the birth or predation rates and watch how the cycle's height and speed respond.</p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Read the graph:</strong> the fox peak always <em>lags</em> the rabbit peak. Ask
        students why the predator maximum comes after the prey maximum, not with it.
      </p>
      <p>
        <strong>Push it to extremes:</strong> a very high predation rate can crash rabbits to near
        zero, taking the foxes down with them — a mini extinction cascade.
      </p>
      <p>
        <strong>Model limits:</strong> real ecosystems have many species, carrying capacities, and
        refuges. Lotka–Volterra is a deliberately simple two-species idealisation — great for the
        core idea, not a full prediction.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'ten-percent',
      prompt: 'Roughly how much energy passes from one trophic level to the next?',
      options: ['About 90%', 'About 50%', 'About 10%', 'Almost 100%'],
      correctIndex: 2,
      explanation:
        'Only ~10% is transferred; the other ~90% is lost as heat, movement, and waste — hence short food chains and few top predators.',
    },
    {
      id: 'lag',
      prompt: 'In the predator–prey cycle, the fox population peaks…',
      options: [
        'At the same time as the rabbits',
        'Shortly after the rabbits',
        'Shortly before the rabbits',
        'It never changes',
      ],
      correctIndex: 1,
      explanation:
        'Foxes need abundant rabbits to grow, so their peak lags behind the rabbit peak. Then heavy predation crashes the rabbits.',
    },
    {
      id: 'energy-direction',
      prompt: 'Energy in a food chain flows…',
      options: [
        'In a full cycle, endlessly reused',
        'One way, from producers up to consumers',
        'From consumers down to producers',
        'Randomly between levels',
      ],
      correctIndex: 1,
      explanation:
        'Unlike nutrients, energy is not recycled — it flows one way from the Sun through producers to consumers and is ultimately lost as heat.',
    },
  ],

  graphs: [
    {
      id: 'populations',
      title: 'Population cycle',
      description: 'Rabbits (prey) and foxes (predator) oscillate out of phase.',
      xLabel: 'time (s)',
      yLabel: 'population',
      series: [
        {
          id: 'prey',
          label: 'Rabbits',
          color: '#c98a3a',
          sample: (s: EcoState, time) => ({ x: time, y: s.prey }),
        },
        {
          id: 'pred',
          label: 'Foxes',
          color: '#d64550',
          sample: (s: EcoState, time) => ({ x: time, y: s.pred }),
        },
      ],
    },
  ],
})
