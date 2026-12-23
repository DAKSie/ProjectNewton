import foxArt from '@/assets/art/fox.svg?raw'
import herbArt from '@/assets/art/herb.svg?raw'
import rabbitArt from '@/assets/art/rabbit.svg?raw'
import sunArt from '@/assets/art/sun.svg?raw'
import { Plus } from 'lucide-react'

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
    // Less than one animal means none left: real populations can go extinct,
    // which the smooth Lotka–Volterra equations alone never allow.
    return { prey: prey < 1 ? 0 : prey, pred: pred < 1 ? 0 : pred }
  },

  actions: [
    {
      id: 'rabbits',
      label: '20 rabbits',
      icon: Plus,
      color: '#e7b77a',
      run: (s) => ({ ...s, prey: Math.min(500, s.prey + 20) }),
    },
    {
      id: 'foxes',
      label: '5 foxes',
      icon: Plus,
      color: '#ff8a9a',
      run: (s) => ({ ...s, pred: Math.min(500, s.pred + 5) }),
    },
  ],

  missions: [
    {
      id: 'fox-extinct',
      title: 'Make the foxes die out',
      hint: 'Foxes starve when rabbits are scarce. Try slow rabbit births and lots of hungry foxes.',
      check: (s) => s.pred === 0,
    },
    {
      id: 'rabbit-boom',
      title: 'Let the rabbits boom past 200',
      hint: 'Rabbits explode when nothing eats them. Fewer foxes = more rabbits!',
      check: (s) => s.prey > 200,
    },
    {
      id: 'sun',
      title: 'Find where ALL the energy comes from',
      hint: 'Every food chain starts with something in the sky.',
      check: (_s, _p, ctx) => ctx.selected === 'sun',
    },
  ],

  intro: {
    art: rabbitArt,
    hook: 'Keep the rabbits and foxes in balance!',
    steps: [
      { target: 'action:rabbits', text: 'Add some rabbits.', doIt: true },
      { target: 'stage', text: 'Watch the foxes follow the rabbits — up, then down.' },
    ],
  },

  createRenderer: createSvgRenderer<EcoState, EcoParams>({
    viewBox: [0, 0, 130, 100],
    // Whole scene fits the stage; zoom buttons would only cover the fox.
    zoom: false,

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
          style: `fill:${color};stroke:#111;stroke-width:1.5px;vector-effect:non-scaling-stroke`,
        })
        ctx.text(label, {
          x: cx,
          y: (top + bottom) / 2 + 1.5,
          'text-anchor': 'middle',
          style: 'fill:#111111;font:700 4px Andika,sans-serif',
        })
      })
      // Real vector art (Fluent Emoji, MIT) for the Sun, the plants, and the animals.
      ctx.art(sunArt, { 'data-part': 'sun', x: 3, y: 4, width: 20, height: 20 })
      ctx.el('path', { d: 'M18 20 L28 34', style: 'stroke:#ffca28;stroke-width:1.5;fill:none' })
      ctx.text('Energy pyramid', {
        x: cx,
        y: 98,
        'text-anchor': 'middle',
        style: 'fill:var(--ink-muted);font:700 4px Andika,sans-serif',
      })

      // ---- Live population scene (right): animals grow with their population ----
      const rabbit = ctx.el('g', { 'data-part': 'primary' })
      ctx.art(rabbitArt, { x: -11, y: -11, width: 22, height: 22 }, rabbit)
      const fox = ctx.el('g', { 'data-part': 'secondary' })
      ctx.art(foxArt, { x: -11, y: -11, width: 22, height: 22 }, fox)
      const grass = ctx.el('g', { 'data-part': 'producers' })
      ctx.art(herbArt, { x: 70, y: 77, width: 16, height: 16 }, grass)
      ctx.art(herbArt, { x: 82, y: 79, width: 14, height: 14 }, grass)

      // Food-chain arrows (energy flows up the chain).
      ctx.el('path', {
        d: 'M84 76 L84 70 M81 73 L84 69 L87 73',
        style: 'stroke:var(--ink);stroke-width:1.2;fill:none;stroke-linecap:round',
      })
      ctx.el('path', {
        d: 'M94 54 L101 46 M97.5 45.5 L101.5 45 L101.5 49',
        style: 'stroke:var(--ink);stroke-width:1.2;fill:none;stroke-linecap:round',
      })

      const rabbitText = ctx.text('', {
        x: 98,
        y: 80,
        'text-anchor': 'start',
        style: 'fill:var(--ink);font:700 4px Andika,sans-serif',
      })
      const foxText = ctx.text('', {
        x: 104,
        y: 14,
        'text-anchor': 'middle',
        style: 'fill:var(--ink);font:700 4px Andika,sans-serif',
      })

      ctx.data.rabbit = rabbit
      ctx.data.fox = fox
      ctx.data.rabbitText = rabbitText
      ctx.data.foxText = foxText
    },

    update(ctx, state) {
      // Animal size tracks population (√ so 500 rabbits still fit); 0 = gone.
      const rabbit = ctx.data.rabbit as SVGGElement | undefined
      const fox = ctx.data.fox as SVGGElement | undefined
      const size = (n: number, base: number) =>
        n <= 0 ? 0 : Math.min(2, (base + Math.sqrt(n) * 1.4) / 10)
      rabbit?.setAttribute('transform', `translate(84 60) scale(${size(state.prey, 4).toFixed(3)})`)
      fox?.setAttribute('transform', `translate(104 38) scale(${size(state.pred, 3).toFixed(3)})`)
      const rabbitText = ctx.data.rabbitText as SVGTextElement | undefined
      const foxText = ctx.data.foxText as SVGTextElement | undefined
      if (rabbitText)
        rabbitText.textContent =
          state.prey === 0 ? 'no rabbits left' : `${Math.round(state.prey)} rabbits`
      if (foxText)
        foxText.textContent = state.pred === 0 ? 'foxes gone!' : `${Math.round(state.pred)} foxes`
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
