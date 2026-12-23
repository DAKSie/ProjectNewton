import microbeArt from '@/assets/art/microbe.svg?raw'
import { createSvgRenderer, type SvgPart } from '@/features/simulations/engine/svg'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Cell Explorer — a labelled cross-section of a eukaryotic cell, switchable
 * between animal and plant. Hover any organelle for its job; cytoplasmic
 * streaming and pulsing mitochondria keep the cell visibly alive.
 */

interface CellState {
  alive: boolean
}

type CellParams = {
  cellType: string
  motion: boolean
}

const STREAMER_COUNT = 14

const ANIMAL_PARTS: SvgPart[] = [
  {
    id: 'membrane',
    label: 'Cell membrane',
    description: 'A flexible phospholipid bilayer that controls what enters and leaves the cell.',
  },
  {
    id: 'cytoplasm',
    label: 'Cytoplasm',
    description: 'The jelly-like fluid where organelles sit and most chemical reactions happen.',
  },
  {
    id: 'nucleus',
    label: 'Nucleus',
    description:
      'The control centre — it stores DNA and directs the cell by controlling gene expression.',
  },
  {
    id: 'nucleolus',
    label: 'Nucleolus',
    description: 'A dense region inside the nucleus that builds ribosomes.',
  },
  {
    id: 'mitochondria',
    label: 'Mitochondria',
    description: 'The powerhouses — they carry out respiration to release energy as ATP.',
  },
  {
    id: 'er',
    label: 'Endoplasmic reticulum',
    description:
      'A folded membrane network. Rough ER (with ribosomes) makes proteins; smooth ER makes lipids.',
  },
  {
    id: 'golgi',
    label: 'Golgi apparatus',
    description:
      'Packages and modifies proteins, then ships them in vesicles to their destination.',
  },
  {
    id: 'ribosome',
    label: 'Ribosomes',
    description: 'Tiny machines that translate mRNA into proteins.',
  },
  {
    id: 'lysosome',
    label: 'Lysosome',
    description: 'Contains digestive enzymes to break down waste and worn-out organelles.',
  },
  {
    id: 'vacuole',
    label: 'Vacuole',
    description: 'Small storage sacs for water, nutrients, and waste in animal cells.',
  },
]

const PLANT_EXTRA: SvgPart[] = [
  {
    id: 'wall',
    label: 'Cell wall',
    description:
      'A rigid cellulose layer outside the membrane that gives the plant cell its shape and support.',
  },
  {
    id: 'chloroplast',
    label: 'Chloroplast',
    description: 'Contains chlorophyll and carries out photosynthesis, turning light into glucose.',
  },
  {
    id: 'vacuole',
    label: 'Central vacuole',
    description: 'A large sac of cell sap that stores water and keeps the cell firm (turgid).',
  },
]

export default defineSimulation<CellState, CellParams>({
  id: 'cell-explorer',
  subjectId: 'biology',
  title: 'Cell Explorer',
  summary:
    'Tour an animal or plant cell organelle by organelle — hover to learn each job, zoom in for a closer look.',
  description:
    'Switch between an animal and a plant cell and inspect every organelle. Hover to reveal its function, click to pin the label, and scroll to zoom right in.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'select',
      id: 'cellType',
      label: 'Cell type',
      defaultValue: 'animal',
      options: [
        { value: 'animal', label: 'Animal cell', description: 'No wall, no chloroplasts' },
        {
          value: 'plant',
          label: 'Plant cell',
          description: 'Cell wall, chloroplasts, big vacuole',
        },
      ],
    },
    { kind: 'toggle', id: 'motion', label: 'Cytoplasmic streaming', defaultValue: true },
  ],
  resetOnParamChange: false,

  init: () => ({ alive: true }),
  step: (state) => state,

  missions: [
    {
      id: 'nucleus',
      title: 'Find the cell’s control center',
      hint: 'It is the big round part that keeps the DNA.',
      check: (_s, _p, ctx) => ctx.selected === 'nucleus',
    },
    {
      id: 'mitochondria',
      title: 'Find a powerhouse that makes energy',
      hint: 'Look for the bean shapes with wiggly lines inside.',
      check: (_s, _p, ctx) => ctx.selected === 'mitochondria',
    },
    {
      id: 'chloroplast',
      title: 'Switch to a plant cell and find where sugar is made',
      hint: 'Choose “Plant cell”, then find the green parts that catch sunlight.',
      check: (_s, p, ctx) => p.cellType === 'plant' && ctx.selected === 'chloroplast',
    },
  ],

  intro: {
    art: microbeArt,
    hook: 'Take a tour inside a living cell!',
    steps: [
      { target: 'stage', text: 'Press any part of the cell.', doIt: true },
      { target: 'param:cellType', text: 'Now compare a plant cell.', doIt: true },
    ],
  },

  createRenderer: createSvgRenderer<CellState, CellParams>({
    viewBox: [0, 0, 100, 100],
    key: (params) => params.cellType,

    build(ctx, params) {
      const plant = params.cellType === 'plant'
      ctx.setParts(plant ? [...ANIMAL_PARTS, ...PLANT_EXTRA] : ANIMAL_PARTS)

      if (plant) {
        // Rigid rectangular cell with a thick cellulose wall.
        ctx.el('rect', {
          'data-part': 'wall',
          x: 6,
          y: 8,
          width: 88,
          height: 84,
          rx: 8,
          style: 'fill:#8a6d3b',
        })
        ctx.el('rect', {
          'data-part': 'membrane',
          x: 9,
          y: 11,
          width: 82,
          height: 78,
          rx: 6,
          style: 'fill:#b7d7a8',
        })
        ctx.el('rect', {
          'data-part': 'cytoplasm',
          x: 11,
          y: 13,
          width: 78,
          height: 74,
          rx: 5,
          style: 'fill:#e6f2df',
        })
        // Large central vacuole dominates the plant cell.
        ctx.el('rect', {
          'data-part': 'vacuole',
          x: 26,
          y: 26,
          width: 48,
          height: 48,
          rx: 10,
          style: 'fill:#cbe8f7',
        })
      } else {
        // Rounded blob for the animal cell.
        ctx.el('ellipse', {
          'data-part': 'membrane',
          cx: 50,
          cy: 50,
          rx: 45,
          ry: 41,
          style: 'fill:#f7c6d9',
        })
        ctx.el('ellipse', {
          'data-part': 'cytoplasm',
          cx: 50,
          cy: 50,
          rx: 42,
          ry: 38,
          style: 'fill:#fde4ee',
        })
      }

      // Nucleus + nucleolus (shared by both).
      const nucleusX = plant ? 24 : 50
      const nucleusY = plant ? 66 : 46
      ctx.el('circle', {
        'data-part': 'nucleus',
        cx: nucleusX,
        cy: nucleusY,
        r: 13,
        style: 'fill:#9b6fd6',
      })
      ctx.el('circle', {
        'data-part': 'nucleolus',
        cx: nucleusX + 3,
        cy: nucleusY - 2,
        r: 5,
        style: 'fill:#5f3a9e',
      })
      // Nuclear pores dotted around the envelope.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        ctx.el('circle', {
          cx: nucleusX + Math.cos(a) * 13,
          cy: nucleusY + Math.sin(a) * 13,
          r: 1,
          style: 'fill:#f3ecfb',
        })
      }

      // Endoplasmic reticulum — concentric arcs hugging the nucleus.
      for (let i = 0; i < 3; i++) {
        ctx.el('path', {
          'data-part': 'er',
          d: `M ${nucleusX - 18 - i * 3} ${nucleusY} A ${18 + i * 3} ${14 + i * 3} 0 0 1 ${nucleusX + 18 + i * 3} ${nucleusY}`,
          style: 'fill:none;stroke:#5b8def;stroke-width:1.4',
        })
      }

      // Golgi apparatus — stacked curved cisternae.
      const gx = plant ? 70 : 74
      const gy = plant ? 66 : 66
      for (let i = 0; i < 4; i++) {
        ctx.el('path', {
          'data-part': 'golgi',
          d: `M ${gx - 8} ${gy + i * 3} q 8 -4 16 0`,
          style: 'fill:none;stroke:#0e9488;stroke-width:1.8;stroke-linecap:round',
        })
      }

      // Mitochondria — a few oval "powerhouses" (animated pulse).
      const mitoSpots: Array<[number, number]> = plant
        ? [
            [72, 24],
            [20, 34],
          ]
        : [
            [26, 30],
            [72, 32],
            [30, 72],
          ]
      const mito: SVGGElement[] = []
      for (const [mx, my] of mitoSpots) {
        const g = ctx.el('g', { 'data-part': 'mitochondria' })
        ctx.el('ellipse', { cx: mx, cy: my, rx: 8, ry: 4.2, style: 'fill:#e8873b' }, g)
        ctx.el(
          'path',
          {
            d: `M ${mx - 6} ${my} q 3 -3 6 0 q 3 3 6 0`,
            style: 'fill:none;stroke:#a2531a;stroke-width:1',
          },
          g,
        )
        mito.push(g)
      }
      ctx.data.mito = mito

      // Chloroplasts (plant only).
      if (plant) {
        const chloroplasts: Array<[number, number]> = [
          [78, 44],
          [16, 52],
          [50, 80],
        ]
        for (const [cxp, cyp] of chloroplasts) {
          const g = ctx.el('g', { 'data-part': 'chloroplast' })
          ctx.el('ellipse', { cx: cxp, cy: cyp, rx: 8, ry: 4.5, style: 'fill:#2f9e44' }, g)
          for (let i = -1; i <= 1; i++) {
            ctx.el('circle', { cx: cxp + i * 3.5, cy: cyp, r: 1.6, style: 'fill:#155724' }, g)
          }
        }
      } else {
        // Lysosome + small vacuoles for the animal cell.
        ctx.el('circle', { 'data-part': 'lysosome', cx: 66, cy: 46, r: 5, style: 'fill:#d64550' })
        ctx.el('circle', { 'data-part': 'vacuole', cx: 40, cy: 74, r: 5.5, style: 'fill:#cbe8f7' })
      }

      // Free ribosomes — scattered dots.
      for (let i = 0; i < 26; i++) {
        const rx = 14 + Math.random() * 72
        const ry = 14 + Math.random() * 72
        ctx.el('circle', { 'data-part': 'ribosome', cx: rx, cy: ry, r: 0.9, style: 'fill:#7a3d12' })
      }

      // Cytoplasmic streaming particles (animated in update).
      const streamers: SVGCircleElement[] = []
      for (let i = 0; i < STREAMER_COUNT; i++) {
        streamers.push(
          ctx.el('circle', { cx: 50, cy: 50, r: 1.1, style: 'fill:#ffffff;opacity:0.6' }),
        )
      }
      ctx.data.streamers = streamers
    },

    update(ctx, _state, params, time) {
      const streamers = ctx.data.streamers as SVGCircleElement[] | undefined
      if (streamers) {
        const moving = params.motion
        streamers.forEach((s, i) => {
          const base = (i / STREAMER_COUNT) * Math.PI * 2
          const speed = moving ? time * 0.6 : 0
          const radius = 30 + (i % 3) * 5
          const cx = 50 + Math.cos(base + speed) * radius
          const cy = 50 + Math.sin(base + speed) * (radius * 0.9)
          s.setAttribute('cx', cx.toFixed(2))
          s.setAttribute('cy', cy.toFixed(2))
        })
      }
      const mito = ctx.data.mito as SVGGElement[] | undefined
      if (mito) {
        mito.forEach((g, i) => {
          const p = params.motion ? 1 + Math.sin(time * 3 + i) * 0.07 : 1
          g.style.transformBox = 'fill-box'
          g.style.transformOrigin = 'center'
          g.style.transform = `scale(${p.toFixed(3)})`
        })
      }
    },
  }),

  formula: {
    name: 'Surface area : volume ratio',
    formula: <span>SA : V</span>,
    description:
      'As a cell grows, volume rises faster than surface area — so its membrane can no longer exchange materials fast enough. This limit is why cells stay microscopic and divide.',
    variables: [
      { symbol: 'SA', name: 'Membrane surface area', unit: 'μm²' },
      { symbol: 'V', name: 'Cell volume', unit: 'μm³' },
    ],
  },

  explanation: (
    <>
      <p>
        A eukaryotic cell is a city of specialised compartments called <strong>organelles</strong>.
        The nucleus is the town hall storing the master plans (DNA); mitochondria are power
        stations; the endoplasmic reticulum and Golgi form the manufacturing-and-shipping district.
      </p>
      <p>
        <strong>Plant cells add three things</strong> an animal cell lacks: a rigid cellulose wall
        for support, chloroplasts to capture sunlight, and a large central vacuole that keeps the
        cell firm. Switch cell types and watch them appear.
      </p>
      <p>
        The white specks drifting through the cytoplasm show cytoplasmic streaming — the real,
        constant motion that shuttles materials around a living cell.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Compare &amp; contrast:</strong> have students list what changes between the animal
        and plant view. Emphasise that both are eukaryotic — same core machinery, plant extras
        layered on top.
      </p>
      <p>
        <strong>Common misconception:</strong> plant cells <em>also</em> have mitochondria, not just
        chloroplasts — they still respire day and night.
      </p>
      <p>
        <strong>Link forward:</strong> the nucleus stores DNA → connects directly to the DNA
        Explorer; chloroplasts → Photosynthesis simulation.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'powerhouse',
      prompt: 'Which organelle releases energy through respiration?',
      options: ['Nucleus', 'Mitochondria', 'Golgi apparatus', 'Ribosome'],
      correctIndex: 1,
      explanation:
        'Mitochondria carry out aerobic respiration, transferring energy from glucose into ATP the cell can use.',
    },
    {
      id: 'plant-only',
      prompt: 'Which structure is found in plant cells but NOT animal cells?',
      options: ['Cell membrane', 'Nucleus', 'Chloroplast', 'Cytoplasm'],
      correctIndex: 2,
      explanation:
        'Chloroplasts (plus a cell wall and large vacuole) are plant features. Membranes, nuclei, and cytoplasm are common to both.',
    },
    {
      id: 'protein-factory',
      prompt: 'Where are proteins assembled from mRNA?',
      options: ['Ribosomes', 'Lysosomes', 'Vacuole', 'Cell wall'],
      correctIndex: 0,
      explanation:
        'Ribosomes translate the mRNA code into chains of amino acids — proteins. Many sit on the rough ER.',
    },
  ],
})
