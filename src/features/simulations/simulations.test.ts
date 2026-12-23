import { describe, expect, it } from 'vitest'

import { computeRate } from '@/features/simulations/catalog/biology/photosynthesis'
import {
  COMPLEMENT,
  HBB_START,
  placeBase,
  type DnaState,
} from '@/features/simulations/catalog/biology/dna-explorer'
import { computePH } from '@/features/simulations/catalog/chemistry/acid-base'
import { ELEMENTS } from '@/features/simulations/catalog/chemistry/data/elements'
import { MOLECULES } from '@/features/simulations/catalog/chemistry/data/molecules'
import {
  PLANETS,
  circularSpeed,
  keplerPeriod,
  semiMajorAxis,
} from '@/features/simulations/catalog/earth-science/planetary-orbits'
import { smallAnglePeriod } from '@/features/simulations/catalog/physics/pendulum'
import {
  defaultParameters,
  type AnySimulationDefinition,
  type ParameterValues,
} from '@/features/simulations/engine/types'
import { simulations } from '@/features/simulations/registry'
import { subjects } from '@/features/subjects/data/subjects'

const STEP = 1 / 240 // matches the engine's fixed physics step

interface Play {
  params?: Partial<ParameterValues>
  /** Action ids pressed at t = 0, in order (or a function deciding per press). */
  actions?: string[] | ((state: unknown) => string | null)
  /** Part tapped on an interactive diagram. */
  selected?: string
  seconds?: number
  /** Settings to switch to halfway through (a student changing their mind). */
  then?: Partial<ParameterValues>
}

/**
 * Run a definition headlessly the way useSimulationRunner does — physics
 * steps, actions, and mission checks — and report which missions completed.
 */
function play(
  def: AnySimulationDefinition,
  { params, actions, selected, seconds = 5, then }: Play = {},
) {
  let p = { ...defaultParameters(def), ...params } as ParameterValues
  let state = def.init(p)
  const done = new Set<string>()
  const apply = (id: string) => {
    const action = def.actions?.find((a) => a.id === id)
    if (!action) throw new Error(`no action ${id}`)
    state = action.run(action.restart ? def.init(p) : state, p)
  }
  if (Array.isArray(actions)) actions.forEach(apply)
  let t = 0
  const check = () => {
    for (const m of def.missions ?? []) {
      if (m.check(state, p, { selected: selected ?? null, time: t })) done.add(m.id)
    }
  }
  check()
  while (t < seconds) {
    if (then && t >= seconds / 2 && t < seconds / 2 + STEP) p = { ...p, ...then } as ParameterValues
    if (typeof actions === 'function') {
      const next = actions(state)
      if (next) apply(next)
    }
    if (!def.isFinished?.(state)) {
      state = def.step(state, STEP, p)
      t += STEP
    } else t += STEP
    check()
  }
  return { state, done, params: p }
}

const loaded = await Promise.all(
  simulations.map(async (entry) => ({ entry, def: (await entry.load()).default })),
)
const sim = (id: string) => loaded.find((l) => l.entry.id === id)!.def

describe('registry', () => {
  it('has unique ids and only known subjects', () => {
    const ids = simulations.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    const subjectIds = new Set(subjects.map((s) => s.id))
    for (const s of simulations) expect(subjectIds.has(s.subjectId)).toBe(true)
  })

  it('every subject has at least one level', () => {
    for (const subject of subjects) {
      expect(simulations.some((s) => s.subjectId === subject.id)).toBe(true)
    }
  })
})

describe.each(loaded)('$entry.id', ({ entry, def }) => {
  it('metadata matches its registry entry', () => {
    expect(def.id).toBe(entry.id)
    expect(def.subjectId).toBe(entry.subjectId)
    expect(def.title).toBe(entry.title)
    expect(def.difficulty).toBe(entry.difficulty)
  })

  it('parameter defaults are valid', () => {
    for (const p of def.parameters) {
      if (p.kind === 'slider') {
        expect(p.defaultValue).toBeGreaterThanOrEqual(p.min)
        expect(p.defaultValue).toBeLessThanOrEqual(p.max)
      }
      if (p.kind === 'select') {
        expect(p.options.map((o) => o.value)).toContain(p.defaultValue)
      }
    }
  })

  it('quiz questions are well-formed', () => {
    for (const q of def.quiz ?? []) {
      expect(q.correctIndex).toBeGreaterThanOrEqual(0)
      expect(q.correctIndex).toBeLessThan(q.options.length)
      expect(new Set(q.options).size).toBe(q.options.length)
    }
  })

  it('has exactly three missions (one per star) with unique ids', () => {
    const ids = (def.missions ?? []).map((m) => m.id)
    expect(ids).toHaveLength(3)
    expect(new Set(ids).size).toBe(3)
  })

  it('no free stars: default settings complete no mission', () => {
    expect([...play(def).done]).toEqual([])
  })

  it('introduces itself: art, a hook, and steps that point at real controls', () => {
    const intro = def.intro
    expect(intro, 'every activity needs an intro').toBeDefined()
    expect(intro!.art).toMatch(/^<svg/)
    expect(intro!.hook.length).toBeGreaterThan(5)
    expect(intro!.steps.length).toBeGreaterThanOrEqual(1)
    expect(intro!.steps.length).toBeLessThanOrEqual(3) // short, or it gets annoying
    const params = new Set(def.parameters.map((p) => `param:${p.id}`))
    const actions = new Set((def.actions ?? []).map((a) => `action:${a.id}`))
    for (const step of intro!.steps) {
      const ok =
        step.target === 'stage' ||
        (step.target === 'actions' && actions.size > 0) ||
        params.has(step.target) ||
        actions.has(step.target)
      expect(ok, `intro target "${step.target}"`).toBe(true)
    }
  })

  it('runs 5 s of physics with finite graph samples', () => {
    const { state } = play(def)
    for (const graph of def.graphs ?? []) {
      for (const series of graph.series) {
        const point = series.sample(state, 5)
        if (point) {
          expect(Number.isFinite(point.x)).toBe(true)
          expect(Number.isFinite(point.y)).toBe(true)
        }
      }
    }
  })
})

/*
 * Every mission must be winnable with the real controls (slider steps, the
 * on-stage buttons). Each entry is one way a student could solve it.
 */
const solutions: Record<string, Record<string, Play>> = {
  'projectile-motion': {
    hit: { params: { speed: 24, angle: 45 }, actions: ['fire'], seconds: 6 },
    high: { params: { speed: 30, angle: 80 }, actions: ['fire'], seconds: 4 },
    moon: { params: { speed: 10, angle: 45, gravity: 1.6 }, actions: ['fire'], seconds: 12 },
  },
  pendulum: {
    'two-seconds': { params: { length: 1, amplitude: 5 }, seconds: 6 },
    moon: { params: { gravity: 1.6 }, seconds: 12 },
    'break-formula': { params: { amplitude: 120 }, seconds: 10 },
  },
  'planetary-orbits': {
    earth: { params: { distance: 1, speedFactor: 1 }, seconds: 4.5 },
    'mars-year': { params: { distance: 1.5, speedFactor: 1.01 }, seconds: 3 },
    escape: { params: { speedFactor: 1.5 }, seconds: 30 },
  },
  'states-of-matter': {
    ice: { params: { temperature: 260 } },
    'boil-nitrogen': { params: { substance: 'nitrogen', temperature: 80 } },
    'liquid-oxygen': { params: { substance: 'oxygen', temperature: 70 } },
  },
  'molecule-builder': {
    'double-bond': { params: { molecule: 'co2' } },
    caffeine: { params: { molecule: 'caffeine' } },
    space: { params: { style: 'space-filling' } },
  },
  'chemical-reactions': {
    fast: {
      params: { temperature: 1000, activationEnergy: 0, countA: 40, countB: 40 },
      seconds: 10,
    },
    stop: { params: { temperature: 100, activationEnergy: 100 }, seconds: 11 },
    catalyst: {
      params: { temperature: 200, activationEnergy: 0, countA: 40, countB: 40 },
      seconds: 10,
    },
  },
  'acid-base': {
    pink: { params: { indicator: 'phenolphthalein' }, seconds: 30 },
    // Like a chemist: 24 mL fast, then one drop at a time until it turns pink.
    endpoint: {
      params: { indicator: 'phenolphthalein', dripRate: 0 },
      actions: (s) => {
        const t = s as { baseAdded: number; pH: number }
        if (t.pH >= 8.2) return null
        return t.baseAdded < 24 - 1e-9 ? 'ml' : 'drop'
      },
      seconds: 1,
    },
    strong: { params: { acidConc: 1, baseConc: 1 }, seconds: 30 },
  },
  'gas-laws': {
    squeeze: { params: { volume: 35 } },
    double: { params: { volume: 35 } },
    charles: { params: { temperature: 400, volume: 93 } },
  },
  'periodic-table': {
    noble: { params: { atomicNumber: 10 } },
    iron: { params: { atomicNumber: 26 } },
    liquid: { params: { atomicNumber: 35 } },
  },
  'human-anatomy': {
    heart: { selected: 'heart' },
    stomach: { selected: 'stomach' },
    kidneys: { selected: 'kidneys' },
  },
  'cell-explorer': {
    nucleus: { selected: 'nucleus' },
    mitochondria: { selected: 'mitochondria' },
    chloroplast: { params: { cellType: 'plant' }, selected: 'chloroplast' },
  },
  'dna-explorer': {
    'fix-one': {
      actions: (s) =>
        (s as DnaState).fixed < 1 ? COMPLEMENT[HBB_START[(s as DnaState).gap]!]! : null,
      seconds: 0.1,
    },
    streak: {
      actions: (s) =>
        (s as DnaState).fixed < 5 ? COMPLEMENT[HBB_START[(s as DnaState).gap]!]! : null,
      seconds: 0.1,
    },
    unzip: { params: { unzip: true } },
  },
  'organ-systems': {
    heart: { params: { system: 'circulatory' }, selected: 'heart' },
    ribs: { params: { system: 'skeletal' }, selected: 'ribs' },
    cord: { params: { system: 'nervous' }, selected: 'cord' },
  },
  photosynthesis: {
    'light-limited': { params: { light: 30 } },
    'full-speed': { params: { light: 100, co2: 100, temperature: 28 } },
    overheat: { params: { temperature: 45 } },
  },
  circuits: {
    light: { params: { closed: true } },
    parallel: { params: { closed: true, bulbs: 2, wiring: 'parallel' } },
    'one-amp': { params: { closed: true, volts: 6 } },
  },
  forces: {
    move: { params: { push: 60 } },
    ice: { params: { surface: 'ice', push: 10 } },
    fast: { params: { surface: 'ice', push: 200, mass: 5 }, seconds: 3 },
  },
  'sink-float': {
    float: { params: { object: 'wood' }, actions: ['drop'], seconds: 8 },
    egg: { params: { object: 'egg', liquid: 'salty' }, actions: ['drop'], seconds: 8 },
    iceberg: { params: { object: 'ice', liquid: 'water' }, actions: ['drop'], seconds: 8 },
  },
  'moon-phases': {
    full: { params: { day: 15 } },
    quarter: { params: { day: 7.5 } },
    crescent: { params: { day: 26 } },
  },
  seasons: {
    summer: { params: { month: 6 } },
    'midnight-sun': { params: { month: 6, latitude: 'arctic' } },
    'no-seasons': { params: { tilt: 0 } },
  },
  'water-cycle': {
    rain: { params: { wind: 100, sun: 100 }, seconds: 14 },
    snow: { params: { wind: 100, sun: 100, temperature: 5 }, seconds: 14 },
    rainbow: { params: { wind: 100, sun: 100 }, seconds: 14 },
  },
  fractions: {
    half: { params: { numerator: 3, denominator: 6 } },
    improper: { params: { numerator: 5, denominator: 4 } },
    'three-quarters': { params: { numerator: 6, denominator: 8 } },
  },
  multiplication: {
    twelve: { params: { rows: 3, columns: 4 } },
    square: { params: { rows: 4, columns: 4 } },
    turnaround: { params: { rows: 3, columns: 8 }, then: { rows: 8, columns: 3 } },
  },
  graphing: {
    target: { params: { slope: 2, intercept: 1 } },
    downhill: { params: { slope: -1 } },
    flat: { params: { slope: 0, intercept: 3 } },
  },
  probability: {
    hundred: { actions: ['roll100'] },
    seven: { params: { dice: '2' }, actions: Array(30).fill('roll100') },
    law: { params: { dice: '1' }, actions: Array(60).fill('roll100') },
  },
  'food-chain': {
    'fox-extinct': { params: { preyGrowth: 0.2, predation: 8, initialFoxes: 20 }, seconds: 60 },
    'rabbit-boom': { params: { predation: 1, initialFoxes: 2 }, seconds: 30 },
    sun: { selected: 'sun' },
  },
}

describe('every mission is winnable', () => {
  for (const { entry, def } of loaded) {
    for (const mission of def.missions ?? []) {
      it(`${entry.id} › ${mission.title}`, () => {
        const solution = solutions[entry.id]?.[mission.id]
        expect(solution, 'add a solution to the table above').toBeDefined()
        expect(play(def, solution).done.has(mission.id)).toBe(true)
      })
    }
  }
})

describe('science checks', () => {
  it('titration pH is exact at key points and monotonic', () => {
    expect(computePH(0.1, 0.1, 0)).toBeCloseTo(1, 6)
    expect(computePH(0.1, 0.1, 25)).toBeCloseTo(7, 6)
    // 50 mL of 0.1 M base into 25 mL of 0.1 M acid: 2.5 mmol OH⁻ excess in 75 mL.
    expect(computePH(0.1, 0.1, 50)).toBeCloseTo(14 + Math.log10(0.0025 / 0.075), 6)
    // A hair before equivalence acid is still in excess: pH must sit just below 7
    // (the old formula ignored water's own H⁺ and reported ~8.7 here).
    const nearEq = computePH(0.1, 0.1, 25 - 1e-6)
    expect(nearEq).toBeLessThan(7)
    expect(nearEq).toBeGreaterThan(6.9)
    let prev = -Infinity
    for (let ml = 0; ml <= 50; ml += 0.001) {
      const ph = computePH(0.1, 0.1, ml)
      expect(ph).toBeGreaterThanOrEqual(prev - 1e-9)
      prev = ph
    }
  })

  it('projectile range matches v²·sin2θ/g', () => {
    const { state, params } = play(sim('projectile-motion'), { actions: ['fire'], seconds: 30 })
    const v = params.speed as number
    const g = params.gravity as number
    const theta = ((params.angle as number) * Math.PI) / 180
    expect((state as { x: number }).x).toBeCloseTo((v * v * Math.sin(2 * theta)) / g, 0)
  })

  it('pendulum: small swings match 2π√(L/g); 90° is ~18% slower', () => {
    const T0 = smallAnglePeriod(1, 9.8)
    const small = play(sim('pendulum'), { params: { length: 1, amplitude: 5 }, seconds: 10 })
    expect((small.state as { measuredPeriod: number }).measuredPeriod / T0).toBeCloseTo(1, 2)
    const large = play(sim('pendulum'), { params: { length: 1, amplitude: 90 }, seconds: 10 })
    expect((large.state as { measuredPeriod: number }).measuredPeriod / T0).toBeCloseTo(1.18, 2)
  })

  it('orbits: Earth-like circle closes after one year; vis-viva and Kepler agree', () => {
    // 1 year = 4 simulation seconds
    const { state } = play(sim('planetary-orbits'), {
      params: { distance: 1, speedFactor: 1 },
      seconds: 4,
    })
    const s = state as { x: number; y: number }
    expect(Math.hypot(s.x - 1, s.y)).toBeLessThan(0.01)
    expect(circularSpeed(1) * 4.74).toBeCloseTo(29.8, 1)
    expect(semiMajorAxis(1, circularSpeed(1))).toBeCloseTo(1, 9)
    expect(keplerPeriod(4)).toBe(8)
    expect(semiMajorAxis(1, circularSpeed(1) * Math.SQRT2 * 1.001)).toBe(Infinity)
  })

  it('NASA planet data obeys Kepler’s third law (T² = a³) within 1%', () => {
    for (const planet of PLANETS) {
      expect(planet.days / 365.25 / keplerPeriod(planet.a)).toBeCloseTo(1, 2)
    }
  })

  it('photosynthesis keeps running when cold and stops when enzymes denature', () => {
    const at = (temperature: number) => computeRate({ light: 100, co2: 100, temperature })
    expect(at(5)).toBeGreaterThan(0)
    expect(at(28)).toBeCloseTo(1, 6)
    expect(at(45)).toBe(0)
    expect(at(10)).toBeLessThan(at(20))
  })

  it('elements 1–36: shells add up to Z, real exceptions and states', () => {
    ELEMENTS.forEach((el, i) => {
      expect(el.z).toBe(i + 1)
      expect(el.shells.reduce((a, b) => a + b, 0)).toBe(el.z)
    })
    const bySymbol = Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e]))
    expect(bySymbol.Cr!.shells).toEqual([2, 8, 13, 1]) // the famous 4s¹ exception
    expect(bySymbol.Cu!.shells).toEqual([2, 8, 18, 1])
    expect(bySymbol.Fe!.z).toBe(26)
    expect(ELEMENTS.filter((e) => e.state === 'liquid').map((e) => e.symbol)).toEqual(['Br'])
  })

  it('PubChem molecules: sane bond lengths and every atom obeys HONC valence', () => {
    const valence: Record<string, number> = { H: 1, O: 2, N: 3, C: 4 }
    for (const [key, m] of Object.entries(MOLECULES)) {
      const bondSum = m.atoms.map(() => 0)
      for (const [a, b, order] of m.bonds) {
        const pa = m.atoms[a]!
        const pb = m.atoms[b]!
        const length = Math.hypot(pa[1] - pb[1], pa[2] - pb[2], pa[3] - pb[3])
        expect(length, `${key} bond ${a}-${b}`).toBeGreaterThan(0.9)
        expect(length, `${key} bond ${a}-${b}`).toBeLessThan(1.6)
        bondSum[a]! += order
        bondSum[b]! += order
      }
      m.atoms.forEach(([el], i) => expect(bondSum[i], `${key} atom ${i} (${el})`).toBe(valence[el]))
    }
    // Water's real bend, straight from the conformer: ~104–105°.
    const [o, h1, h2] = MOLECULES.water!.atoms
    const v1 = [h1![1] - o![1], h1![2] - o![2], h1![3] - o![3]]
    const v2 = [h2![1] - o![1], h2![2] - o![2], h2![3] - o![3]]
    const dot = v1[0]! * v2[0]! + v1[1]! * v2[1]! + v1[2]! * v2[2]!
    const angle = (Math.acos(dot / (Math.hypot(...v1) * Math.hypot(...v2))) * 180) / Math.PI
    expect(angle).toBeGreaterThan(103)
    expect(angle).toBeLessThan(106)
  })

  it('DNA: the real HBB gene start, and pairing only accepts the complement', () => {
    // NCBI RefSeq NM_000518.5, CDS: Met-Val-His-Leu-Thr-Pro-Glu-Glu-Lys-Ser.
    expect(HBB_START).toBe('ATGGTGCATCTGACTCCTGAGGAGAAGTCT')
    expect(HBB_START.slice(18, 21)).toBe('GAG') // codon 7: the sickle-cell site
    const start: DnaState = { gap: 0, fixed: 0, streak: 2, flash: 0, good: true }
    const params = { basePairs: 20, spin: 0, unzip: false }
    expect(placeBase(start, params, 'T')).toMatchObject({ fixed: 1, streak: 3, good: true })
    expect(placeBase(start, params, 'G')).toMatchObject({ fixed: 0, streak: 0, good: false })
  })
})
