import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Periodic Table Explorer — scrub through the first 20 elements and watch
 * the Bohr model rebuild itself: electrons orbiting in shells (2, 8, 8, 2
 * filling), with the element's position highlighted on a mini periodic
 * table. The animation makes electron configuration a moving picture rather
 * than a string of numbers.
 */

interface ElementInfo {
  z: number
  symbol: string
  name: string
  mass: number
  shells: number[]
  category: string
  group: number
  period: number
}

const CATEGORY_COLORS: Record<string, string> = {
  'alkali metal': 'oklch(0.62 0.19 30)',
  'alkaline earth': 'oklch(0.68 0.15 70)',
  'transition metal': 'oklch(0.6 0.1 250)',
  'post-transition': 'oklch(0.6 0.09 180)',
  metalloid: 'oklch(0.62 0.12 150)',
  nonmetal: 'oklch(0.58 0.17 255)',
  halogen: 'oklch(0.6 0.19 300)',
  'noble gas': 'oklch(0.65 0.17 340)',
}

const ELEMENTS: ElementInfo[] = [
  {
    z: 1,
    symbol: 'H',
    name: 'Hydrogen',
    mass: 1.008,
    shells: [1],
    category: 'nonmetal',
    group: 1,
    period: 1,
  },
  {
    z: 2,
    symbol: 'He',
    name: 'Helium',
    mass: 4.003,
    shells: [2],
    category: 'noble gas',
    group: 18,
    period: 1,
  },
  {
    z: 3,
    symbol: 'Li',
    name: 'Lithium',
    mass: 6.94,
    shells: [2, 1],
    category: 'alkali metal',
    group: 1,
    period: 2,
  },
  {
    z: 4,
    symbol: 'Be',
    name: 'Beryllium',
    mass: 9.012,
    shells: [2, 2],
    category: 'alkaline earth',
    group: 2,
    period: 2,
  },
  {
    z: 5,
    symbol: 'B',
    name: 'Boron',
    mass: 10.81,
    shells: [2, 3],
    category: 'metalloid',
    group: 13,
    period: 2,
  },
  {
    z: 6,
    symbol: 'C',
    name: 'Carbon',
    mass: 12.011,
    shells: [2, 4],
    category: 'nonmetal',
    group: 14,
    period: 2,
  },
  {
    z: 7,
    symbol: 'N',
    name: 'Nitrogen',
    mass: 14.007,
    shells: [2, 5],
    category: 'nonmetal',
    group: 15,
    period: 2,
  },
  {
    z: 8,
    symbol: 'O',
    name: 'Oxygen',
    mass: 15.999,
    shells: [2, 6],
    category: 'nonmetal',
    group: 16,
    period: 2,
  },
  {
    z: 9,
    symbol: 'F',
    name: 'Fluorine',
    mass: 18.998,
    shells: [2, 7],
    category: 'halogen',
    group: 17,
    period: 2,
  },
  {
    z: 10,
    symbol: 'Ne',
    name: 'Neon',
    mass: 20.18,
    shells: [2, 8],
    category: 'noble gas',
    group: 18,
    period: 2,
  },
  {
    z: 11,
    symbol: 'Na',
    name: 'Sodium',
    mass: 22.99,
    shells: [2, 8, 1],
    category: 'alkali metal',
    group: 1,
    period: 3,
  },
  {
    z: 12,
    symbol: 'Mg',
    name: 'Magnesium',
    mass: 24.305,
    shells: [2, 8, 2],
    category: 'alkaline earth',
    group: 2,
    period: 3,
  },
  {
    z: 13,
    symbol: 'Al',
    name: 'Aluminium',
    mass: 26.982,
    shells: [2, 8, 3],
    category: 'post-transition',
    group: 13,
    period: 3,
  },
  {
    z: 14,
    symbol: 'Si',
    name: 'Silicon',
    mass: 28.085,
    shells: [2, 8, 4],
    category: 'metalloid',
    group: 14,
    period: 3,
  },
  {
    z: 15,
    symbol: 'P',
    name: 'Phosphorus',
    mass: 30.974,
    shells: [2, 8, 5],
    category: 'nonmetal',
    group: 15,
    period: 3,
  },
  {
    z: 16,
    symbol: 'S',
    name: 'Sulfur',
    mass: 32.06,
    shells: [2, 8, 6],
    category: 'nonmetal',
    group: 16,
    period: 3,
  },
  {
    z: 17,
    symbol: 'Cl',
    name: 'Chlorine',
    mass: 35.45,
    shells: [2, 8, 7],
    category: 'halogen',
    group: 17,
    period: 3,
  },
  {
    z: 18,
    symbol: 'Ar',
    name: 'Argon',
    mass: 39.948,
    shells: [2, 8, 8],
    category: 'noble gas',
    group: 18,
    period: 3,
  },
  {
    z: 19,
    symbol: 'K',
    name: 'Potassium',
    mass: 39.098,
    shells: [2, 8, 8, 1],
    category: 'alkali metal',
    group: 1,
    period: 4,
  },
  {
    z: 20,
    symbol: 'Ca',
    name: 'Calcium',
    mass: 40.078,
    shells: [2, 8, 8, 2],
    category: 'alkaline earth',
    group: 2,
    period: 4,
  },
]

interface AtomState {
  angle: number
}

type AtomParams = {
  atomicNumber: number
  orbitSpeed: number
  showTable: boolean
}

export default defineSimulation<AtomState, AtomParams>({
  id: 'periodic-table',
  subjectId: 'chemistry',
  title: 'Periodic Table Explorer',
  summary:
    'Scrub through the first 20 elements and watch electron shells fill — 2, 8, 8 — as the Bohr atom rebuilds live.',
  description:
    'Slide through hydrogen to calcium and watch electrons populate shells one by one. The mini periodic table shows why the table has the shape it does: each row is a shell being filled.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'atomicNumber',
      label: 'Atomic number (Z)',
      min: 1,
      max: 20,
      step: 1,
      defaultValue: 6,
    },
    {
      kind: 'slider',
      id: 'orbitSpeed',
      label: 'Orbit speed',
      min: 0,
      max: 3,
      step: 0.1,
      defaultValue: 1,
    },
    { kind: 'toggle', id: 'showTable', label: 'Show periodic table', defaultValue: true },
  ],
  resetOnParamChange: false,

  init: () => ({ angle: 0 }),
  step: (state, dt, params) => {
    state.angle += params.orbitSpeed * dt
    return state
  },

  createRenderer: createCanvas2DRenderer<AtomState, AtomParams>({
    draw(ctx, view, state, params) {
      const element = ELEMENTS[params.atomicNumber - 1] ?? ELEMENTS[0]!
      const line = themeColor('--line')
      const ink = themeColor('--ink')
      const faint = themeColor('--ink-faint')
      const accent = themeColor('--accent')
      const categoryColor = CATEGORY_COLORS[element.category] ?? accent

      const tableHeight = params.showTable ? Math.min(view.height * 0.3, 150) : 0
      const atomCx = view.width / 2
      const atomCy = (view.height - tableHeight) / 2
      const maxRadius = Math.min(atomCx, atomCy) - 24

      // Nucleus
      ctx.fillStyle = categoryColor
      ctx.beginPath()
      ctx.arc(atomCx, atomCy, 22, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'white'
      ctx.font = '700 15px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(element.symbol, atomCx, atomCy)
      ctx.textBaseline = 'alphabetic'

      // Shells + electrons
      const shellGap = (maxRadius - 40) / Math.max(element.shells.length, 1)
      element.shells.forEach((electronCount, shellIndex) => {
        const radius = 44 + shellIndex * shellGap
        ctx.strokeStyle = line
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(atomCx, atomCy, radius, 0, Math.PI * 2)
        ctx.stroke()

        // Inner shells orbit faster; alternate direction for depth.
        const direction = shellIndex % 2 === 0 ? 1 : -1
        const shellAngle = state.angle * direction * (1.6 - shellIndex * 0.3)
        ctx.fillStyle = accent
        for (let e = 0; e < electronCount; e++) {
          const theta = shellAngle + (e / electronCount) * Math.PI * 2
          ctx.beginPath()
          ctx.arc(
            atomCx + Math.cos(theta) * radius,
            atomCy + Math.sin(theta) * radius,
            4.5,
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      })

      // Element facts
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '600 16px Inter, sans-serif'
      ctx.fillText(`${element.name} (${element.z})`, 20, 30)
      ctx.fillStyle = faint
      ctx.font = '12px Inter, sans-serif'
      ctx.fillText(`mass ${element.mass} u`, 20, 50)
      ctx.fillText(`shells ${element.shells.join(', ')}`, 20, 66)
      ctx.fillStyle = categoryColor
      ctx.fillText(element.category, 20, 82)

      // Mini periodic table
      if (params.showTable) {
        const cols = 18
        const cell = Math.min((view.width - 40) / cols, tableHeight / 4.6)
        const tableW = cell * cols
        const originX = (view.width - tableW) / 2
        const originY = view.height - tableHeight + (tableHeight - cell * 4) / 2

        for (const el of ELEMENTS) {
          const x = originX + (el.group - 1) * cell
          const y = originY + (el.period - 1) * cell
          const isCurrent = el.z === element.z
          ctx.fillStyle = isCurrent ? (CATEGORY_COLORS[el.category] ?? accent) : line
          ctx.globalAlpha = isCurrent ? 1 : 0.45
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2)
          ctx.globalAlpha = 1
          if (cell >= 16) {
            ctx.fillStyle = isCurrent ? 'white' : faint
            ctx.font = `${isCurrent ? '700' : '400'} ${Math.floor(cell * 0.42)}px Inter, sans-serif`
            ctx.textAlign = 'center'
            ctx.fillText(el.symbol, x + cell / 2, y + cell * 0.68)
          }
        }
      }
    },
  }),

  formula: {
    name: 'Shell capacity',
    formula: (
      <span>
        capacity = 2n<sup>2</sup>
      </span>
    ),
    description:
      'Shell n holds at most 2n² electrons: 2, 8, 18, 32… For the first 20 elements the filling order you see is 2, 8, 8, 2 — the third shell pauses at 8 while the fourth begins.',
    variables: [
      { symbol: 'n', name: 'Shell number (1 = innermost)' },
      { symbol: '2n²', name: 'Maximum electrons in shell n' },
    ],
  },

  explanation: (
    <>
      <p>
        The periodic table is not an arbitrary chart —{' '}
        <strong>its shape is electron configuration made visible</strong>. Each row (period)
        corresponds to a shell being filled; each column (group) collects elements whose outer shell
        looks the same.
      </p>
      <p>
        Scrub the slider and watch: lithium, sodium, and potassium each start a new row with exactly
        one lonely outer electron — which is why all three react the same violent way with water.
      </p>
      <p>
        A full outer shell (helium, neon, argon) is chemically content: the noble gases at the
        table's right edge barely react with anything.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Pattern hunt:</strong> ask students to find all elements with exactly one outer
        electron using only the slider — then reveal they just discovered Group 1.
      </p>
      <p>
        <strong>Model honesty:</strong> the Bohr model is a teaching model. Electrons are not
        planets on circular tracks — real orbitals are probability clouds (s, p, d). It still
        predicts shell counts and reactivity trends correctly for Z ≤ 20.
      </p>
      <p>
        <strong>Why 2, 8, 8 and not 2, 8, 18?</strong> The 4s subshell fills before 3d — a good
        extension topic for advanced students heading into transition metals.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'group-meaning',
      prompt: 'Elements in the same column (group) of the periodic table share…',
      options: [
        'The same atomic mass',
        'The same number of shells',
        'The same number of outer-shell electrons',
        'The same color',
      ],
      correctIndex: 2,
      explanation:
        'Chemistry is done by the outer electrons. Same outer configuration → same behavior, which is exactly why the table is arranged in columns.',
    },
    {
      id: 'period-meaning',
      prompt: 'Moving down one row (period) in the table means the atom gains…',
      options: [
        'One more proton',
        'A whole new electron shell',
        'One more neutron',
        'A stronger nucleus only',
      ],
      correctIndex: 1,
      explanation:
        'Each period starts filling a new, larger shell — which is why atoms get bigger down a group even as the nucleus gets heavier.',
    },
    {
      id: 'noble-stability',
      prompt: 'Why are noble gases like neon and argon so unreactive?',
      options: [
        'They are too heavy to react',
        'Their outer electron shell is completely full',
        'They have no electrons',
        'They are always cold',
      ],
      correctIndex: 1,
      explanation:
        'A full outer shell is the lowest-energy arrangement. With nothing to gain by sharing, taking, or giving electrons, noble gases simply do not bother.',
    },
  ],
})
