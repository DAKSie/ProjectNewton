import batteryArt from '@/assets/art/battery.svg?raw'
import bulbArt from '@/assets/art/light-bulb.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Circuit Builder — Ohm's law with real bulbs. Each bulb is a 6 Ω resistor;
 * in series the current shares one path (bulbs dim), in parallel every bulb
 * gets the full battery voltage (each glows like a single bulb). Electrons
 * stream around the loop at a speed set by the current.
 */

const BULB_OHMS = 6
/** Power at which a bulb looks fully bright (W). */
const FULL_GLOW = 6

interface CircuitState {
  /** Electron drift phase along the loop (0..1, wraps). */
  phase: number
}

type CircuitParams = {
  volts: number
  bulbs: number
  wiring: string
  closed: boolean
}

/** Total current (A) and the power in each bulb (W) for these settings. */
export function solveCircuit(p: CircuitParams): { current: number; bulbPower: number } {
  if (!p.closed) return { current: 0, bulbPower: 0 }
  if (p.wiring === 'parallel') {
    // Every branch sees the full voltage: I = V/R each, n branches add up.
    const branch = p.volts / BULB_OHMS
    return { current: branch * p.bulbs, bulbPower: p.volts * branch }
  }
  // Series: one path, resistances add.
  const current = p.volts / (BULB_OHMS * p.bulbs)
  return { current, bulbPower: current * current * BULB_OHMS }
}

export default defineSimulation<CircuitState, CircuitParams>({
  id: 'circuits',
  subjectId: 'physics',
  title: 'Circuit Builder',
  summary: 'Flip the switch, add batteries and bulbs, and see how electricity really flows.',
  description:
    'A battery, a switch, and up to three bulbs. Wire them in a line (series) or side by side (parallel) and use Ohm’s law to predict how bright each bulb will be.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'volts',
      label: 'Battery voltage',
      min: 1.5,
      max: 12,
      step: 1.5,
      unit: 'V',
      defaultValue: 3,
    },
    { kind: 'slider', id: 'bulbs', label: 'Bulbs', min: 1, max: 3, step: 1, defaultValue: 1 },
    {
      kind: 'select',
      id: 'wiring',
      label: 'Wiring',
      defaultValue: 'series',
      options: [
        { value: 'series', label: 'In a line (series)', description: 'One path for the current' },
        {
          value: 'parallel',
          label: 'Side by side (parallel)',
          description: 'A path for each bulb',
        },
      ],
    },
    { kind: 'toggle', id: 'closed', label: 'Switch on', defaultValue: false },
  ],
  resetOnParamChange: false,

  init: () => ({ phase: 0 }),
  step: (state, dt, params) => {
    state.phase = (state.phase + solveCircuit(params).current * 0.12 * dt) % 1
    return state
  },

  missions: [
    {
      id: 'light',
      title: 'Turn on the light!',
      hint: 'Electricity needs a complete loop. Close the gap with the switch.',
      check: (_s, p) => solveCircuit(p).bulbPower > 0.5,
    },
    {
      id: 'parallel',
      title: 'Light 2 bulbs, each as bright as 1 bulb alone',
      hint: 'In a line, bulbs share the push and get dim. Try wiring them side by side.',
      check: (_s, p) =>
        p.bulbs >= 2 &&
        Math.abs(solveCircuit(p).bulbPower - (p.volts * p.volts) / BULB_OHMS) < 1e-9 &&
        p.closed,
    },
    {
      id: 'one-amp',
      title: 'Make exactly 1 amp of current flow',
      hint: 'Ohm’s law: current = voltage ÷ resistance. One bulb is 6 Ω.',
      check: (_s, p) => Math.abs(solveCircuit(p).current - 1) < 1e-9,
    },
  ],

  intro: {
    art: bulbArt,
    hook: 'Can you light up the bulb?',
    steps: [
      { target: 'param:closed', text: 'Flip the switch on to close the loop.', doIt: true },
      { target: 'param:volts', text: 'More voltage pushes harder — watch the bulb.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<CircuitState, CircuitParams>({
    draw(ctx, view, state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const accent = themeColor('--accent')
      const { current, bulbPower } = solveCircuit(params)
      const glow = Math.min(1, bulbPower / FULL_GLOW)

      // The loop: a rectangle; battery on the left, switch on the bottom.
      const x0 = view.width * 0.16
      const x1 = view.width * 0.88
      const y0 = view.height * 0.34
      const y1 = view.height * 0.84
      ctx.strokeStyle = ink
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      const gapL = (x0 + x1) / 2 - 22
      const gapR = gapL + 44
      ctx.beginPath()
      ctx.moveTo(gapL, y1)
      ctx.lineTo(x0, y1)
      ctx.lineTo(x0, y0)
      ctx.lineTo(x1, y0)
      ctx.lineTo(x1, y1)
      ctx.lineTo(gapR, y1)
      ctx.stroke()

      // Switch: a lever that closes the gap.
      ctx.beginPath()
      ctx.moveTo(gapL, y1)
      if (params.closed) ctx.lineTo(gapR, y1)
      else ctx.lineTo(gapL + 38, y1 - 22)
      ctx.stroke()
      ctx.fillStyle = ink
      for (const x of [gapL, gapR]) {
        ctx.beginPath()
        ctx.arc(x, y1, 6, 0, Math.PI * 2)
        ctx.fill()
      }

      // Bulbs: in a line along the top wire, or side by side as rungs.
      const size = Math.min(70, view.height * 0.26)
      const bulbAt: Array<[number, number]> = []
      for (let i = 0; i < params.bulbs; i++) {
        const t = (i + 1) / (params.bulbs + 1)
        if (params.wiring === 'parallel') {
          const x = x0 + 70 + (x1 - x0 - 70) * t
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.moveTo(x, y0)
          ctx.lineTo(x, y1 - 2)
          ctx.stroke()
          bulbAt.push([x, (y0 + y1) / 2])
        } else {
          bulbAt.push([x0 + (x1 - x0) * t, y0 - size * 0.32])
        }
      }
      for (const [x, y] of bulbAt) {
        if (glow > 0) {
          const halo = ctx.createRadialGradient(
            x,
            y - size * 0.15,
            4,
            x,
            y - size * 0.15,
            size * 1.1,
          )
          halo.addColorStop(0, `rgba(255, 214, 64, ${0.9 * glow})`)
          halo.addColorStop(1, 'rgba(255, 214, 64, 0)')
          ctx.fillStyle = halo
          ctx.fillRect(x - size * 1.2, y - size * 1.3, size * 2.4, size * 2.4)
        }
        ctx.globalAlpha = 0.45 + 0.55 * glow
        drawArt(ctx, bulbArt, x, y, size)
        ctx.globalAlpha = 1
      }

      // Battery art on the left wire.
      ctx.fillStyle = themeColor('--surface')
      ctx.fillRect(x0 - size * 0.45, (y0 + y1) / 2 - size * 0.55, size * 0.9, size * 1.1)
      drawArt(ctx, batteryArt, x0, (y0 + y1) / 2, size * 1.05)

      // Electrons drifting around the loop (speed ∝ current).
      if (current > 0) {
        const per = 2 * (x1 - x0) + 2 * (y1 - y0)
        ctx.fillStyle = accent
        for (let i = 0; i < 18; i++) {
          let d = ((i / 18 + state.phase) % 1) * per
          let x: number
          let y: number
          if (d < y1 - y0) [x, y] = [x0, y1 - d]
          else if ((d -= y1 - y0) < x1 - x0) [x, y] = [x0 + d, y0]
          else if ((d -= x1 - x0) < y1 - y0) [x, y] = [x1, y0 + d]
          else [x, y] = [x1 - (d - (y1 - y0)), y1]
          ctx.beginPath()
          ctx.arc(x, y, 4, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Readouts
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 17px Andika, sans-serif'
      ctx.fillText(
        params.closed ? `current ${current.toFixed(2)} A` : 'switch off — no loop, no current',
        12,
        24,
      )
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillText(`${params.volts} V · each bulb ${bulbPower.toFixed(1)} W`, 12, 44)
    },
  }),

  formula: {
    name: 'Ohm’s law',
    formula: <span>V = I × R</span>,
    description:
      'Voltage (the push) equals current (the flow) times resistance (how hard the bulb fights back). In series the resistances add; in parallel each bulb gets the full voltage.',
    variables: [
      { symbol: 'V', name: 'Voltage — the battery’s push', unit: 'volts (V)' },
      { symbol: 'I', name: 'Current — how much electricity flows', unit: 'amps (A)' },
      { symbol: 'R', name: 'Resistance — each bulb here is 6 Ω', unit: 'ohms (Ω)' },
    ],
  },

  explanation: (
    <>
      <p>
        Electricity only flows around a <strong>complete loop</strong>. Open the switch and the loop
        breaks — the electrons stop and the bulb goes dark.
      </p>
      <p>
        The battery <strong>pushes</strong> (voltage). The bulb <strong>resists</strong> — and that
        fight is what makes its thin wire glow.
      </p>
      <p>
        Put bulbs <strong>in a line</strong> and they share the push, so each gets dimmer. Put them{' '}
        <strong>side by side</strong> and each gets its own path and the full push — that is how the
        lights in your house are wired.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Model:</strong> bulbs are ideal 6 Ω resistors and the battery has no internal
        resistance, so parallel bulbs never dim. Real batteries sag under load — a good extension
        question.
      </p>
      <p>
        <strong>Prediction task:</strong> before wiring 2 bulbs in series, ask students to predict
        brightness. Power per bulb drops to a quarter (P = I²R with I halved), not a half.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'loop',
      prompt: 'Why does the bulb go out when the switch is off?',
      options: [
        'The battery runs out',
        'The loop is broken, so current cannot flow',
        'The bulb gets cold',
        'Switches eat electricity',
      ],
      correctIndex: 1,
      explanation: 'Current needs a complete path. An open switch is a gap in the loop.',
    },
    {
      id: 'ohm',
      prompt: 'A 6 V battery and one 6 Ω bulb. How much current flows?',
      options: ['36 A', '1 A', '12 A', '0 A'],
      correctIndex: 1,
      explanation: 'I = V ÷ R = 6 ÷ 6 = 1 amp.',
    },
    {
      id: 'parallel',
      prompt: 'Two bulbs wired side by side (parallel) are…',
      options: [
        'Each as bright as one bulb alone',
        'Each half as bright',
        'Both off',
        'Brighter than one bulb alone',
      ],
      correctIndex: 0,
      explanation:
        'In parallel each bulb gets the full battery voltage, so each glows like a single bulb.',
    },
  ],
})
