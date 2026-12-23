import atomSymbolArt from '@/assets/art/atom-symbol.svg?raw'
import {
  ELEMENTS,
  type ElementCategory,
} from '@/features/simulations/catalog/chemistry/data/elements'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Periodic Table Explorer — scrub through the first 36 elements (real data
 * from PubChem, see data/elements.ts) and watch
 * the Bohr model rebuild itself: electrons orbiting in shells (2, 8, 18…
 * filling), with the element's position highlighted on a mini periodic
 * table. The animation makes electron configuration a moving picture rather
 * than a string of numbers.
 */

const CATEGORY_COLORS: Record<ElementCategory, string> = {
  'alkali metal': 'oklch(0.62 0.19 30)',
  'alkaline earth': 'oklch(0.68 0.15 70)',
  'transition metal': 'oklch(0.6 0.1 250)',
  'post-transition': 'oklch(0.6 0.09 180)',
  metalloid: 'oklch(0.62 0.12 150)',
  nonmetal: 'oklch(0.58 0.17 255)',
  halogen: 'oklch(0.6 0.19 300)',
  'noble gas': 'oklch(0.65 0.17 340)',
}

const byZ = (z: number) => ELEMENTS[z - 1] ?? ELEMENTS[0]!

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
    'Step through the first 36 elements and watch electron shells fill as the atom rebuilds — from hydrogen to krypton.',
  description:
    'Step from hydrogen to krypton and watch electrons fill their shells one by one. The mini periodic table shows why the table has its shape: each row is a shell being filled.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'atomicNumber',
      label: 'Atomic number (Z)',
      min: 1,
      max: 36,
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

  missions: [
    {
      id: 'noble',
      title: 'Build an atom with a completely full outer shell',
      hint: 'Full outer shells belong to the noble gases, at the far right of the table.',
      check: (_s, p) => byZ(p.atomicNumber).category === 'noble gas',
    },
    {
      id: 'iron',
      title: 'Find the metal that carries oxygen in your blood',
      hint: 'It is iron (Fe), and it has 26 electrons.',
      check: (_s, p) => byZ(p.atomicNumber).symbol === 'Fe',
    },
    {
      id: 'liquid',
      title: 'Find the only element here that is a liquid',
      hint: 'Almost everything is a solid or a gas at room temperature. Look near the end of the list!',
      check: (_s, p) => byZ(p.atomicNumber).state === 'liquid',
    },
  ],

  intro: {
    art: atomSymbolArt,
    hook: 'Build every atom from hydrogen to krypton!',
    steps: [
      { target: 'param:atomicNumber', text: 'Add a proton — and an electron joins!', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<AtomState, AtomParams>({
    draw(ctx, view, state, params) {
      const element = byZ(params.atomicNumber)
      const line = themeColor('--line')
      const ink = themeColor('--ink')
      const faint = themeColor('--ink-faint')
      const accent = themeColor('--accent')
      const categoryColor = CATEGORY_COLORS[element.category] ?? accent

      const tableHeight = params.showTable ? Math.min(view.height * 0.3, 150) : 0
      // Facts sit on top; the atom takes whatever space is left above the table.
      const factsHeight = 92
      const atomCx = view.width / 2
      const atomCy = factsHeight + (view.height - tableHeight - factsHeight) / 2
      const maxRadius = Math.max(
        24,
        Math.min(view.width / 2, (view.height - tableHeight - factsHeight) / 2) - 6,
      )
      const nucleus = Math.min(22, Math.max(11, maxRadius * 0.22))
      const firstShell = nucleus + 12
      const shellGap = (maxRadius - firstShell) / Math.max(element.shells.length - 1, 1)
      const electronR = Math.min(4.5, Math.max(2.5, shellGap * 0.3))

      // Shells + electrons
      element.shells.forEach((electronCount, shellIndex) => {
        const radius = firstShell + shellIndex * shellGap
        ctx.strokeStyle = line
        ctx.globalAlpha = 0.5
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(atomCx, atomCy, radius, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1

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
            electronR,
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      })

      // Nucleus (drawn last so it sits on top), outlined like every stage object.
      ctx.fillStyle = categoryColor
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(atomCx, atomCy, nucleus, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = 'white'
      ctx.font = `700 ${Math.round(nucleus * 0.75)}px Fredoka, Andika, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(element.symbol, atomCx, atomCy)
      ctx.textBaseline = 'alphabetic'

      // Element facts (top-left), short enough for a 375px-wide phone.
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 19px Fredoka, Andika, sans-serif'
      ctx.fillText(`${element.name} · ${element.z} electrons`, 14, 26)
      ctx.fillStyle = faint
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillText(`shells ${element.shells.join(' · ')}   mass ${element.mass} u`, 14, 46)
      ctx.fillText(
        `${element.state} at room temp · ${element.discovered === 'Ancient' ? 'known since ancient times' : `found ${element.discovered}`}`,
        14,
        64,
      )
      ctx.fillStyle = categoryColor
      ctx.font = '700 14px Andika, sans-serif'
      ctx.fillText(element.category, 14, 83)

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
            ctx.font = `${isCurrent ? '700' : '400'} ${Math.floor(cell * 0.42)}px Andika, sans-serif`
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
      'Shell n holds at most 2n² electrons: 2, 8, 18, 32… Up to calcium the third shell pauses at 8 while the fourth begins; from scandium (21) to zinc (30) it fills back up to 18 — those are the transition metals.',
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
        predicts shell counts and reactivity trends well for Z ≤ 20; for the transition metals it is
        only a rough guide.
      </p>
      <p>
        <strong>Why 2, 8, 8 and not 2, 8, 18?</strong> The 4s subshell fills before 3d — step from
        calcium (20) to zinc (30) and watch the third shell refill from 8 to 18. A good extension
        topic for advanced students heading into transition metals.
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
