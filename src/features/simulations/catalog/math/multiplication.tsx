import appleArt from '@/assets/art/red-apple.svg?raw'
import cookieArt from '@/assets/art/cookie.svg?raw'
import strawberryArt from '@/assets/art/strawberry.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Times Tables — multiplication as rows and columns, following the
 * concrete → pictorial → abstract sequence used in math teaching: real
 * objects (apples) in an array, the same array as an area of unit squares,
 * and the equation with skip-counting underneath.
 */

export const ITEMS: Record<string, { label: string; art: string }> = {
  apples: { label: 'Apples', art: appleArt },
  cookies: { label: 'Cookies', art: cookieArt },
  strawberries: { label: 'Strawberries', art: strawberryArt },
}

interface ArrayState {
  /** Every rows×columns pair the student has made ("3x8"), for the turnaround mission. */
  seen: string[]
}

type ArrayParams = {
  rows: number
  columns: number
  item: string
  squares: boolean
}

export default defineSimulation<ArrayState, ArrayParams>({
  id: 'multiplication',
  subjectId: 'math',
  title: 'Times Tables',
  summary: 'Line up apples in rows and columns and watch multiplication appear.',
  description:
    'Multiplication is counting in rows. Build an array of apples, turn on the squares to see its area, and discover why 3 × 8 is the same as 8 × 3.',
  difficulty: 'beginner',

  parameters: [
    { kind: 'slider', id: 'rows', label: 'Rows', min: 1, max: 10, step: 1, defaultValue: 2 },
    {
      kind: 'slider',
      id: 'columns',
      label: 'In each row',
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 5,
    },
    {
      kind: 'select',
      id: 'item',
      label: 'Things to count',
      defaultValue: 'apples',
      options: Object.entries(ITEMS).map(([value, i]) => ({ value, label: i.label })),
    },
    { kind: 'toggle', id: 'squares', label: 'Show the squares (area)', defaultValue: false },
  ],
  resetOnParamChange: false,

  init: (p) => ({ seen: [`${p.rows}x${p.columns}`] }),
  step: (state, _dt, p) => {
    const key = `${p.rows}x${p.columns}`
    if (!state.seen.includes(key)) state.seen.push(key)
    return state
  },

  missions: [
    {
      id: 'twelve',
      title: 'Make 12 in a rectangle (more than one row)',
      hint: '12 can be 2 rows of 6, or 3 rows of 4. Try one!',
      check: (_s, p) => p.rows * p.columns === 12 && p.rows > 1 && p.columns > 1,
    },
    {
      id: 'square',
      title: 'Make a square number',
      hint: 'A square has the same number of rows as there are in each row — like 4 × 4.',
      check: (_s, p) => p.rows === p.columns && p.rows > 1,
    },
    {
      id: 'turnaround',
      title: 'Turn an array around: make 3 × 8, then 8 × 3',
      hint: 'Swap the rows and the number in each row. Is the total the same?',
      check: (s) =>
        s.seen.some((key) => {
          const [r, c] = key.split('x')
          return r !== c && s.seen.includes(`${c}x${r}`)
        }),
    },
  ],

  intro: {
    art: appleArt,
    hook: 'Count faster with rows!',
    steps: [
      { target: 'param:rows', text: 'Add another row of apples.', doIt: true },
      {
        target: 'param:squares',
        text: 'Turn on the squares to see the same array as an area.',
        doIt: true,
      },
    ],
  },

  createRenderer: createCanvas2DRenderer<ArrayState, ArrayParams>({
    draw(ctx, view, _state, p) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const art = (ITEMS[p.item] ?? ITEMS.apples!).art

      // Equation first, big; skip-counting underneath.
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 26px Fredoka, Andika, sans-serif'
      ctx.fillText(`${p.rows} × ${p.columns} = ${p.rows * p.columns}`, 12, 32)
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      const counts = Array.from({ length: p.rows }, (_, i) => (i + 1) * p.columns)
      ctx.fillText(`count by ${p.columns}s: ${counts.join(', ')}`, 12, 52)

      // The array, fitted into the space below.
      const top = 66
      const cell = Math.min((view.width - 24) / p.columns, (view.height - top - 10) / p.rows, 56)
      const x0 = (view.width - cell * p.columns) / 2
      for (let r = 0; r < p.rows; r++) {
        for (let c = 0; c < p.columns; c++) {
          const x = x0 + c * cell
          const y = top + r * cell
          if (p.squares) {
            ctx.fillStyle = r % 2 ? '#c9b8ff' : '#e3d9ff'
            ctx.fillRect(x, y, cell, cell)
            ctx.strokeStyle = '#111'
            ctx.lineWidth = 2
            ctx.strokeRect(x, y, cell, cell)
          }
          drawArt(ctx, art, x + cell / 2, y + cell / 2, cell * (p.squares ? 0.62 : 0.86))
        }
        // Row tally at the end of each row: the running total.
        ctx.fillStyle = muted
        ctx.font = `700 ${Math.max(10, Math.min(14, cell * 0.35))}px Andika, sans-serif`
        ctx.textAlign = 'left'
        if (x0 + p.columns * cell + 34 < view.width) {
          ctx.fillText(
            String((r + 1) * p.columns),
            x0 + p.columns * cell + 6,
            top + r * cell + cell * 0.62,
          )
        }
      }
    },
  }),

  formula: {
    name: 'Arrays and area',
    formula: <span>rows × columns = total</span>,
    description:
      'An array of 3 rows of 4 has 3 × 4 = 12 things — and 12 unit squares of area. Turning it on its side gives 4 rows of 3: the same 12. That is why a × b = b × a.',
    variables: [{ symbol: '×', name: 'times: “rows of”' }],
  },

  explanation: (
    <>
      <p>
        Multiplying is a fast way to <strong>add the same number again and again</strong>. 3 rows of
        4 apples is 4 + 4 + 4 = 12, or 3 × 4.
      </p>
      <p>
        Lining things up in rows and columns makes an <strong>array</strong>. Turn on the squares
        and the array becomes a rectangle: its area is the answer.
      </p>
      <p>
        Turn an array around and the total stays the same: 3 × 8 = 8 × 3. Knowing that halves the
        times tables you need to learn!
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>CRA sequence:</strong> start with objects (apples), add squares (pictorial area
        model), then focus on the equation (abstract). Move back and forth as needed.
      </p>
      <p>
        <strong>Square numbers:</strong> ask which totals can be made as a square array (4, 9, 16…)
        and why 12 cannot.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'meaning',
      prompt: '4 rows of 5 apples. How many apples?',
      options: ['9', '20', '45', '54'],
      correctIndex: 1,
      explanation: '4 × 5 = 5 + 5 + 5 + 5 = 20.',
    },
    {
      id: 'commutative',
      prompt: '6 × 7 = 42. So 7 × 6 = …',
      options: ['13', '42', '67', 'It depends'],
      correctIndex: 1,
      explanation: 'Turning the array around does not change how many things there are.',
    },
    {
      id: 'square',
      prompt: 'Which number can be made into a square array?',
      options: ['12', '15', '16', '18'],
      correctIndex: 2,
      explanation: '16 = 4 × 4: four rows of four make a perfect square.',
    },
  ],
})
