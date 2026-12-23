import globeShowingAmericasArt from '@/assets/art/globe-showing-americas.svg?raw'
import sunArt from '@/assets/art/sun.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Planetary Orbits — Newtonian gravity around the Sun in solar units
 * (AU, years, solar masses), where GM☉ = 4π² AU³/yr². Kepler's three laws
 * are not coded in; they emerge from F = GMm/r². The stage shades equal-time
 * wedges so the second law (equal areas in equal times) is visible.
 */

const GM = 4 * Math.PI * Math.PI
const WEDGE_INTERVAL = 0.05 // years of orbit per shaded wedge
const ESCAPE_RADIUS = 8 // AU — beyond this the planet has left the stage
/** Orbit years per simulation second: Earth takes 4 s per lap at 1× speed. */
const YEARS_PER_SECOND = 0.25

/*
 * The real inner planets, from NASA's Planetary Fact Sheet (public domain):
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/
 * a = mean distance from the Sun (10⁶ km ÷ 149.6), e = orbital eccentricity,
 * period in Earth days. Drawn as reference ellipses (Sun at one focus).
 */
export const PLANETS = [
  { name: 'Mercury', a: 57.9 / 149.6, e: 0.206, days: 88.0, color: '#b9b2a6' },
  { name: 'Venus', a: 108.2 / 149.6, e: 0.007, days: 224.7, color: '#ffbd59' },
  { name: 'Earth', a: 1, e: 0.017, days: 365.2, color: '#7fdcff' },
  { name: 'Mars', a: 228.0 / 149.6, e: 0.094, days: 687.0, color: '#ff8a6b' },
] as const

interface OrbitState {
  x: number
  y: number
  vx: number
  vy: number
  trail: Array<{ x: number; y: number }>
  /** Start point of each completed equal-time wedge (alternately shaded). */
  wedges: Array<{ x: number; y: number }>
  wedgeTimer: number
  time: number
  escaped: boolean
}

type OrbitParams = {
  distance: number
  speedFactor: number
  showWedges: boolean
}

/** Speed for a circular orbit at radius r (AU/yr). */
export function circularSpeed(r: number): number {
  return Math.sqrt(GM / r)
}

/** Kepler's third law: period in years from semi-major axis in AU. */
export function keplerPeriod(semiMajorAxis: number): number {
  return Math.sqrt(semiMajorAxis ** 3)
}

/** Semi-major axis from the vis-viva equation; Infinity when unbound. */
export function semiMajorAxis(r: number, v: number): number {
  const inv = 2 / r - (v * v) / GM
  return inv > 0 ? 1 / inv : Infinity
}

export function stepOrbit(state: OrbitState, dt: number, params: OrbitParams): OrbitState {
  if (state.escaped) return state
  const total = dt * YEARS_PER_SECOND
  // Adaptive sub-steps: ~50 per local dynamical time, so close perihelion
  // passes stay accurate without slowing wide orbits.
  const r0 = Math.hypot(state.x, state.y)
  const n = Math.min(200, Math.ceil(total / (0.02 * Math.sqrt(r0 ** 3 / GM))))
  const h = total / n
  for (let i = 0; i < n; i++) {
    // Velocity Verlet: time-reversible, keeps orbits closed over many laps.
    const r3 = Math.hypot(state.x, state.y) ** 3
    const ax = (-GM * state.x) / r3
    const ay = (-GM * state.y) / r3
    const x = state.x + state.vx * h + 0.5 * ax * h * h
    const y = state.y + state.vy * h + 0.5 * ay * h * h
    const r3n = Math.hypot(x, y) ** 3
    state.vx += 0.5 * (ax + (-GM * x) / r3n) * h
    state.vy += 0.5 * (ay + (-GM * y) / r3n) * h
    state.x = x
    state.y = y
  }
  state.time += total
  const { x, y } = state

  const last = state.trail[state.trail.length - 1]
  if (!last || Math.hypot(x - last.x, y - last.y) > 0.02) {
    state.trail.push({ x, y })
    if (state.trail.length > 4000) state.trail.shift()
  }
  state.wedgeTimer += total
  if (state.wedgeTimer >= WEDGE_INTERVAL) {
    state.wedgeTimer -= WEDGE_INTERVAL
    state.wedges.push({ x, y })
    if (state.wedges.length > 400) state.wedges.shift()
  }
  if (Math.hypot(x, y) > Math.max(ESCAPE_RADIUS, params.distance * 3)) state.escaped = true
  return state
}

export default defineSimulation<OrbitState, OrbitParams>({
  id: 'planetary-orbits',
  subjectId: 'earth-science',
  title: 'Planetary Orbits',
  summary:
    'Launch a planet around the Sun and watch Kepler’s three laws emerge from gravity alone — ellipses, equal areas, and T² = a³.',
  description:
    'Set a planet’s distance and launch speed. Gravity does the rest: circles, ellipses, or escape. Shaded wedges each cover the same time, so you can see the planet speed up near the Sun.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'distance',
      label: 'Starting distance',
      min: 0.4,
      max: 3,
      step: 0.1,
      unit: 'AU',
      defaultValue: 1,
    },
    {
      kind: 'slider',
      id: 'speedFactor',
      label: 'Launch speed (× circular)',
      min: 0.5,
      max: 1.5,
      step: 0.01,
      unit: '×',
      defaultValue: 1.2,
    },
    { kind: 'toggle', id: 'showWedges', label: 'Shade equal-time wedges', defaultValue: true },
  ],
  resetOnParamChange: true,

  init: (params) => ({
    x: params.distance,
    y: 0,
    vx: 0,
    vy: circularSpeed(params.distance) * params.speedFactor,
    trail: [{ x: params.distance, y: 0 }],
    wedges: [{ x: params.distance, y: 0 }],
    wedgeTimer: 0,
    time: 0,
    escaped: false,
  }),
  step: stepOrbit,
  isFinished: (state) => state.escaped,

  missions: [
    {
      id: 'earth',
      title: 'Copy Earth: a circle at 1 AU for a whole year',
      hint: 'Set the distance to 1 AU and the launch speed to exactly 1.00 × circular.',
      check: (s, p) =>
        Math.abs(p.distance - 1) < 0.01 && Math.abs(p.speedFactor - 1) < 0.005 && s.time >= 1,
    },
    {
      id: 'mars-year',
      title: 'Make a year as long as Mars’ (1.88 years)',
      hint: 'Bigger orbits take longer. Try starting around 1.5 AU.',
      check: (s, p) => {
        const a = semiMajorAxis(p.distance, circularSpeed(p.distance) * p.speedFactor)
        return Number.isFinite(a) && Math.abs(keplerPeriod(a) - 1.88) <= 0.08 && s.time > 0.5
      },
    },
    {
      id: 'escape',
      title: 'Escape the Sun!',
      hint: 'Launch faster and faster. Past about 1.41 × circular, gravity can’t pull you back.',
      check: (s) => s.escaped,
    },
  ],

  intro: {
    art: globeShowingAmericasArt,
    hook: 'Can you keep a planet in orbit?',
    steps: [
      { target: 'param:speedFactor', text: 'Change how fast the planet is launched.', doIt: true },
      {
        target: 'stage',
        text: 'Each shaded wedge takes the same time. Spot where the planet speeds up!',
      },
    ],
  },

  createRenderer: createCanvas2DRenderer<OrbitState, OrbitParams>({
    draw(ctx, view, state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const accent = themeColor('--accent')

      const v0 = circularSpeed(params.distance) * params.speedFactor
      const a = semiMajorAxis(params.distance, v0)
      // Fit the whole predicted orbit (aphelion = 2a − r₀) or a generous view when unbound.
      const extent = Number.isFinite(a) ? Math.max(params.distance, 2 * a - params.distance) : 4
      const scale = (Math.min(view.width, view.height) / 2 - 36) / Math.min(extent * 1.1, 8)
      const cx = view.width / 2
      const cy = view.height / 2
      const sx = (x: number) => cx + x * scale
      const sy = (y: number) => cy - y * scale

      // Real planet orbits (NASA data) as faint reference ellipses, Sun at a focus.
      ctx.lineWidth = 2
      ctx.font = '700 12px Andika, sans-serif'
      ctx.textAlign = 'center'
      PLANETS.forEach((planet, i) => {
        const b = planet.a * Math.sqrt(1 - planet.e ** 2)
        const centerX = cx - planet.a * planet.e * scale // focus offset
        if (planet.a * (1 + planet.e) * scale > Math.min(view.width, view.height) / 2) return
        ctx.strokeStyle = planet.color
        ctx.setLineDash([3, 5])
        ctx.beginPath()
        ctx.ellipse(centerX, cy, planet.a * scale, b * scale, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
        // Labels alternate above/below so neighbouring orbits don't collide;
        // orbits too small to read stay unlabeled.
        if (b * scale < 26) return
        ctx.fillStyle = muted
        const above = i % 2 === 0
        ctx.fillText(planet.name, centerX, above ? cy - b * scale - 4 : cy + b * scale + 13)
      })

      // Equal-time wedges (Kepler II)
      if (params.showWedges && state.wedges.length > 1) {
        for (let i = 1; i < state.wedges.length; i++) {
          const p0 = state.wedges[i - 1]!
          const p1 = state.wedges[i]!
          ctx.fillStyle = i % 2 ? accent : muted
          ctx.globalAlpha = 0.18
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(sx(p0.x), sy(p0.y))
          ctx.lineTo(sx(p1.x), sy(p1.y))
          ctx.closePath()
          ctx.fill()
        }
        ctx.globalAlpha = 1
      }

      // Trail
      ctx.strokeStyle = ink
      ctx.lineWidth = 2
      ctx.beginPath()
      state.trail.forEach((p, i) =>
        i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y)),
      )
      ctx.stroke()

      // Sun + planet: vector art (Fluent Emoji, MIT); the planet is drawn as Earth.
      drawArt(ctx, sunArt, cx, cy, 40)
      drawArt(ctx, globeShowingAmericasArt, sx(state.x), sy(state.y), 26)

      // Readouts
      const r = Math.hypot(state.x, state.y)
      const v = Math.hypot(state.vx, state.vy)
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 14px Andika, sans-serif'
      ctx.fillText(`r = ${r.toFixed(2)} AU   v = ${(v * 4.74).toFixed(1)} km/s`, 16, 26)
      ctx.font = '13px Andika, sans-serif'
      ctx.fillStyle = muted
      ctx.fillText(
        Number.isFinite(a)
          ? `a = ${a.toFixed(2)} AU → Kepler period √(a³) = ${keplerPeriod(a).toFixed(2)} yr`
          : 'Unbound: speed ≥ √2 × circular — the planet escapes',
        16,
        view.height - 14,
      )
      ctx.fillText(`t = ${state.time.toFixed(2)} yr`, 16, 46)
    },
  }),

  formula: {
    name: 'Kepler’s third law',
    formula: (
      <span>
        T<sup>2</sup> = a<sup>3</sup>
      </span>
    ),
    description:
      'With T in years and a (the semi-major axis) in astronomical units, the square of the period equals the cube of the orbit size for anything orbiting the Sun. Earth: a = 1 AU, T = 1 yr. Mars: a = 1.52 AU, T = 1.88 yr.',
    variables: [
      { symbol: 'T', name: 'Orbital period', unit: 'years' },
      { symbol: 'a', name: 'Semi-major axis (half the longest diameter)', unit: 'AU' },
    ],
  },

  explanation: (
    <>
      <p>
        Only one rule runs this simulation:{' '}
        <strong>gravity weakens with the square of distance</strong>. Kepler’s laws, which took him
        years of Mars observations to find, fall out of it automatically.
      </p>
      <p>
        <strong>1st law:</strong> launch faster or slower than circular speed and the orbit becomes
        an ellipse with the Sun at one focus, not the centre. <strong>2nd law:</strong> each shaded
        wedge spans the same time. Near the Sun they are short and fat, far away long and thin —
        same area, because the planet moves faster when closer. <strong>3rd law:</strong> bigger
        orbits take disproportionately longer: T² = a³.
      </p>
      <p>
        Push the launch speed to about 1.41× circular (√2) and the planet never comes back — that is
        escape velocity.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Earth check:</strong> at 1 AU and 1.00×, the orbit is circular, takes 1 year, and
        the speed readout shows about 29.8 km/s — Earth’s real orbital speed.
      </p>
      <p>
        <strong>Seasons misconception:</strong> Earth’s orbit is nearly circular (eccentricity
        0.017). Seasons come from axial tilt, not distance — Earth is actually closest to the Sun in
        early January.
      </p>
      <p>
        <strong>Units:</strong> the simulation uses GM☉ = 4π² AU³/yr², which is why Kepler’s third
        law appears with no constants.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'kepler-2',
      prompt: 'Where in an elliptical orbit does a planet move fastest?',
      options: [
        'Farthest from the Sun',
        'Closest to the Sun',
        'It moves at constant speed',
        'Halfway between',
      ],
      correctIndex: 1,
      explanation:
        'Equal areas in equal times: near the Sun the wedge is short, so the planet must cover more of its path to sweep the same area.',
    },
    {
      id: 'kepler-3',
      prompt: 'A planet orbits at a = 4 AU. Its period is…',
      options: ['4 years', '8 years', '16 years', '64 years'],
      correctIndex: 1,
      explanation: 'T² = a³ = 64, so T = 8 years.',
    },
    {
      id: 'seasons',
      prompt: 'What mainly causes Earth’s seasons?',
      options: [
        'Earth’s changing distance from the Sun',
        'The tilt of Earth’s axis',
        'The Sun’s brightness changing',
        'The Moon’s orbit',
      ],
      correctIndex: 1,
      explanation:
        'Earth’s orbit is almost circular. The 23.4° axial tilt changes how directly sunlight hits each hemisphere through the year.',
    },
  ],

  graphs: [
    {
      id: 'distance',
      title: 'Distance from the Sun',
      xLabel: 'time (yr)',
      yLabel: 'r (AU)',
      series: [{ id: 'r', label: 'r', sample: (s) => ({ x: s.time, y: Math.hypot(s.x, s.y) }) }],
    },
    {
      id: 'speed',
      title: 'Orbital speed',
      description: 'Peaks exactly when distance is smallest.',
      xLabel: 'time (yr)',
      yLabel: 'v (km/s)',
      series: [
        {
          id: 'v',
          label: 'v',
          color: 'var(--chart-2)',
          // 1 AU/yr = 4.74 km/s
          sample: (s) => ({ x: s.time, y: Math.hypot(s.vx, s.vy) * 4.74 }),
        },
      ],
    },
  ],
})
