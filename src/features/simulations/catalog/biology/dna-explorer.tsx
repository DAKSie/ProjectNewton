import dnaArt from '@/assets/art/dna.svg?raw'
import * as THREE from 'three'

import {
  createThreeRenderer,
  disposeGroup,
  outlined,
  toonRamp,
} from '@/features/simulations/engine/three'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * DNA Explorer — a real B-DNA double helix and a base-pairing game.
 *
 * Geometry is measured, not made up. From the Dickerson–Drew dodecamer crystal
 * structure (RCSB PDB 1BNA, CC0): twist ≈ 34° per base pair, rise 3.4 Å,
 * phosphate radius ≈ 9 Å, and the two strands' sugars sit ~140° apart around
 * the axis — not 180° — which is what carves the major and minor grooves.
 * The helix is right-handed, like real B-DNA.
 *
 * The letters are real too: the first 30 bases of the human hemoglobin gene
 * HBB (NCBI RefSeq NM_000518.5, coding sequence) — the gene that, with one
 * letter changed in codon 7 (GAG → GTG), causes sickle-cell disease.
 */

export const HBB_START = 'ATGGTGCATCTGACTCCTGAGGAGAAGTCT'
export const COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }

const S = 0.28 // scene units per ångström
const RISE = 3.38 * S
const RADIUS = 9 * S
const TWIST = (2 * Math.PI) / 10.5 // B-DNA in solution: 10.5 base pairs per turn
const GROOVE = (140 * Math.PI) / 180 // angular gap between paired sugars (PDB 1BNA)

/** Base colors double as the A/T/G/C button backgrounds (black letters ≥ 4.5:1). */
export const BASE_HEX: Record<string, string> = {
  A: '#e0563b',
  T: '#f0c419',
  G: '#2f9e44',
  C: '#6b8fe0',
}

export interface DnaState {
  /** Base pair whose partner is missing (the one to fix). */
  gap: number
  fixed: number
  streak: number
  /** Seconds left on the right/wrong flash; `good` says which. */
  flash: number
  good: boolean
}

type DnaParams = {
  basePairs: number
  spin: number
  unzip: boolean
}

/** Try a base in the gap. Right → score and move the gap; wrong → streak resets. */
export function placeBase(state: DnaState, params: DnaParams, base: string): DnaState {
  const gap = state.gap % params.basePairs
  const right = COMPLEMENT[HBB_START[gap]!] === base
  return right
    ? {
        gap: (gap + 7) % params.basePairs,
        fixed: state.fixed + 1,
        streak: state.streak + 1,
        flash: 1,
        good: true,
      }
    : { ...state, streak: 0, flash: 1, good: false }
}

/** Point on a right-handed helix (y up): x = r·sin θ, z = r·cos θ. */
function helix(angle: number, y: number, r: number) {
  return new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r)
}

/** Orient a unit-height cylinder group to span from a to b. */
function span(obj: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const dir = new THREE.Vector3().subVectors(b, a)
  obj.scale.set(1, dir.length(), 1)
  obj.position.copy(a).add(b).multiplyScalar(0.5)
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
}

interface Pair {
  left: THREE.Object3D
  right: THREE.Object3D
  halfL: THREE.Object3D
  halfR: THREE.Object3D
  linkL?: THREE.Object3D
  linkR?: THREE.Object3D
}

function buildHelix(group: THREE.Group, count: number, ramp: THREE.Texture): Pair[] {
  disposeGroup(group)
  const bead = new THREE.SphereGeometry(0.34, 18, 12)
  const stick = new THREE.CylinderGeometry(0.12, 0.12, 1, 10)
  const link = new THREE.CylinderGeometry(0.16, 0.16, 1, 10)
  const pairs: Pair[] = []
  for (let i = 0; i < count; i++) {
    const base = HBB_START[i]!
    const left = outlined(bead, 0xf2efe6, ramp, 1.22)
    const right = outlined(bead, 0xdad6cc, ramp, 1.22)
    const halfL = outlined(stick, new THREE.Color(BASE_HEX[base]!).getHex(), ramp, 1.5)
    const halfR = outlined(stick, new THREE.Color(BASE_HEX[COMPLEMENT[base]!]!).getHex(), ramp, 1.5)
    // Outline hulls on sticks grow sideways only.
    for (const half of [halfL, halfR]) half.children[1]!.scale.set(1.5, 1, 1.5)
    group.add(left, right, halfL, halfR)
    const pair: Pair = { left, right, halfL, halfR }
    if (i > 0) {
      pair.linkL = outlined(link, 0xf2efe6, ramp, 1.3)
      pair.linkR = outlined(link, 0xdad6cc, ramp, 1.3)
      for (const l of [pair.linkL, pair.linkR]) l.children[1]!.scale.set(1.3, 1, 1.3)
      group.add(pair.linkL, pair.linkR)
    }
    pairs.push(pair)
  }
  return pairs
}

/** Big letter on a colored disc, for the base waiting for its partner. */
function letterSprite(): { sprite: THREE.Sprite; set: (letter: string) => void } {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const texture = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }))
  sprite.scale.setScalar(1.6)
  sprite.renderOrder = 10
  const set = (letter: string) => {
    const c = canvas.getContext('2d')!
    c.clearRect(0, 0, 128, 128)
    c.fillStyle = BASE_HEX[letter]!
    c.strokeStyle = '#111'
    c.lineWidth = 10
    c.beginPath()
    c.arc(64, 64, 54, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#111'
    c.font = '700 72px Fredoka, Andika, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(letter, 64, 70)
    texture.needsUpdate = true
  }
  return { sprite, set }
}

export default defineSimulation<DnaState, DnaParams>({
  id: 'dna-explorer',
  subjectId: 'biology',
  title: 'DNA Explorer',
  summary:
    'Fix a real human gene! Spin a true-to-life DNA helix and snap the right letter into each broken pair.',
  description:
    'A real double helix: the right-handed twist and grooves come from a measured DNA crystal, and the letters are the start of the human hemoglobin gene. Fix each broken pair with its partner — A with T, G with C.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'basePairs',
      label: 'Base pairs',
      min: 10,
      max: HBB_START.length,
      step: 1,
      defaultValue: 20,
    },
    {
      kind: 'slider',
      id: 'spin',
      label: 'Spin speed',
      min: 0,
      max: 2,
      step: 0.1,
      defaultValue: 0.4,
    },
    { kind: 'toggle', id: 'unzip', label: 'Unzip the strands', defaultValue: false },
  ],
  resetOnParamChange: false,

  init: () => ({ gap: 4, fixed: 0, streak: 0, flash: 0, good: true }),
  step: (state, dt) =>
    state.flash > 0 ? { ...state, flash: Math.max(0, state.flash - dt) } : state,

  actions: (['A', 'T', 'G', 'C'] as const).map((base) => ({
    id: base,
    label: base,
    color: BASE_HEX[base]!,
    run: (s: DnaState, p: DnaParams) => placeBase(s, p, base),
  })),

  missions: [
    {
      id: 'fix-one',
      title: 'Fix a broken base pair',
      hint: 'Look at the letter with no partner. A always pairs with T, and G with C.',
      check: (s) => s.fixed >= 1,
    },
    {
      id: 'streak',
      title: 'Fix 5 pairs in a row with no mistakes',
      hint: 'Remember the rule: A–T and G–C. Say it out loud before you press!',
      check: (s) => s.streak >= 5,
    },
    {
      id: 'unzip',
      title: 'Unzip the DNA like a cell copying it',
      hint: 'Turn on “Unzip the strands” in Controls and watch the strands come apart.',
      check: (_s, p) => p.unzip,
    },
  ],

  intro: {
    art: dnaArt,
    hook: 'Fix a real human gene!',
    steps: [
      { target: 'stage', text: 'One letter lost its partner — it floats next to the helix.' },
      { target: 'actions', text: 'A pairs with T, G pairs with C. Press the partner!', doIt: true },
    ],
  },

  createRenderer: createThreeRenderer<DnaState, DnaParams>({
    cameraPosition: [0, 0, 19],
    fov: 45,
    setup({ scene }) {
      scene.add(new THREE.AmbientLight(0xffffff, 1.4))
      const key = new THREE.DirectionalLight(0xffffff, 2)
      key.position.set(5, 6, 8)
      scene.add(key)

      // holder (lays the helix sideways, takes the drag) → spinner (turns it
      // about its own axis) → { group (rebuilt meshes), letter sprite }.
      const holder = new THREE.Group()
      const spinner = new THREE.Group()
      const group = new THREE.Group()
      const ramp = toonRamp()
      const label = letterSprite()
      spinner.add(group, label.sprite)
      holder.add(spinner)
      scene.add(holder)
      scene.userData = {
        holder,
        spinner,
        group,
        ramp,
        label,
        builtCount: 0,
        pairs: [],
        lastLetter: '',
      }
      return () => {
        disposeGroup(group)
        ramp.dispose()
      }
    },
    update({ scene, camera, drag, overlay }, state, params, time) {
      const data = scene.userData as {
        holder: THREE.Group
        spinner: THREE.Group
        group: THREE.Group
        ramp: THREE.Texture
        label: ReturnType<typeof letterSprite>
        builtCount: number
        pairs: Pair[]
        lastLetter: string
      }
      const count = params.basePairs
      if (data.builtCount !== count) {
        data.pairs = buildHelix(data.group, count, data.ramp)
        data.builtCount = count
      }
      const gap = state.gap % count
      // Replication fork sweeps along the molecule while unzipping.
      const fork = params.unzip ? (Math.sin(time * 0.6) * 0.5 + 0.5) * (count + 2) : -1

      let prevL: THREE.Vector3 | null = null
      let prevR: THREE.Vector3 | null = null
      data.pairs.forEach((pair, i) => {
        const y = (i - (count - 1) / 2) * RISE
        const angle = i * TWIST
        const open = THREE.MathUtils.clamp(fork - i, 0, 1)
        const r = RADIUS + open * 1.8
        const pl = helix(angle, y, r)
        const pr = helix(angle + GROOVE, y, r)
        pair.left.position.copy(pl)
        pair.right.position.copy(pr)

        const mid = new THREE.Vector3().addVectors(pl, pr).multiplyScalar(0.5)
        const paired = open < 0.95
        pair.halfL.visible = paired
        pair.halfR.visible = paired && i !== gap
        if (paired) {
          span(pair.halfL, pl, mid)
          span(pair.halfR, mid, pr)
        }
        if (pair.linkL && pair.linkR && prevL && prevR) {
          span(pair.linkL, prevL, pl)
          span(pair.linkR, prevR, pr)
        }
        prevL = pl
        prevR = pr

        if (i === gap) {
          // The waiting base's letter floats just outside the helix.
          data.label.sprite.position.set(pl.x * 1.45, pl.y, pl.z * 1.45)
        }
      })

      const letter = HBB_START[gap]!
      if (data.lastLetter !== letter) {
        data.label.set(letter)
        data.lastLetter = letter
      }
      data.label.sprite.visible = fork < 0
      // Lie the helix sideways (stages are wider than tall) and spin it about its axis.
      data.holder.rotation.set(drag.x, 0, Math.PI / 2)
      data.spinner.rotation.y = time * params.spin + drag.y

      // Fit the camera to the helix length for this stage's aspect ratio.
      const halfLength = (count * RISE) / 2 + 1.5
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      camera.position.set(0, 0, Math.max(halfLength / (tan * camera.aspect), (RADIUS + 3) / tan))
      camera.lookAt(0, -0.6, 0)

      const flash =
        state.flash > 0
          ? state.good
            ? '<span class="text-success">Yes! Perfect pair!</span>'
            : '<span class="text-danger">Not that one — try again!</span>'
          : `Which letter pairs with <b>${letter}</b>?`
      const html = `<div class="font-display text-xl">${flash}</div><div class="text-ink-muted text-sm">Fixed ${state.fixed} · streak ${state.streak}</div>`
      if (overlay.innerHTML !== html) overlay.innerHTML = html
    },
  }),

  formula: {
    name: 'Complementary base pairing',
    formula: <span>A — T &nbsp;·&nbsp; G — C</span>,
    description:
      'Adenine always pairs with thymine, and guanine always pairs with cytosine. This rule lets each strand act as a template to rebuild the other — the basis of copying genetic information.',
    variables: [
      { symbol: 'A', name: 'Adenine (pairs with T)' },
      { symbol: 'T', name: 'Thymine (pairs with A)' },
      { symbol: 'G', name: 'Guanine (pairs with C)' },
      { symbol: 'C', name: 'Cytosine (pairs with G)' },
    ],
  },

  explanation: (
    <>
      <p>
        DNA is a <strong>double helix</strong>: two backbones twisted around each other, joined by
        rungs of paired letters, like a spiral ladder. It twists to the right — about one full turn
        every 10 rungs.
      </p>
      <p>
        The pairing rule never changes: <strong>A pairs with T</strong> and{' '}
        <strong>G pairs with C</strong>. So if you know one side, you always know the other.
      </p>
      <p>
        Look closely: the backbones are not opposite each other. The gaps between them are uneven —
        a wide <strong>major groove</strong> and a narrow <strong>minor groove</strong>. Proteins
        read DNA by fitting into these grooves.
      </p>
      <p>
        These letters are real! They are the start of <strong>HBB</strong>, the human gene for
        hemoglobin, which carries oxygen in your blood. Changing just one letter (GAG to GTG in the
        7th group of three) causes sickle-cell disease.
      </p>
      <p>
        Unzip the strands to see how a cell copies DNA: each separated strand is a template for a
        brand-new partner strand.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Template logic:</strong> read a few bases off one strand and have students predict
        the partner strand using A–T / G–C. Then unzip to check.
      </p>
      <p>
        <strong>Why two H-bonds vs three:</strong> A–T pairs share two hydrogen bonds, G–C share
        three — so GC-rich DNA is harder to separate. A good extension for stronger students.
      </p>
      <p>
        <strong>Model scope:</strong> this shows structure and base pairing, not the enzymes
        (helicase, polymerase) that do the real work — a natural lead-in to those.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'pairing',
      prompt: 'In DNA, adenine (A) always pairs with…',
      options: ['Guanine (G)', 'Cytosine (C)', 'Thymine (T)', 'Another adenine (A)'],
      correctIndex: 2,
      explanation: 'A pairs with T, and G pairs with C. These complementary pairings never vary.',
    },
    {
      id: 'template',
      prompt: 'If one DNA strand reads G–A–T–C, its complementary strand reads…',
      options: ['C–T–A–G', 'G–A–T–C', 'T–C–G–A', 'A–G–C–T'],
      correctIndex: 0,
      explanation: 'Each base is replaced by its partner: G→C, A→T, T→A, C→G, giving C–T–A–G.',
    },
    {
      id: 'replication',
      prompt: 'Why can DNA be copied so accurately?',
      options: [
        'The strands are identical',
        'Each strand is a template whose complement is fixed by base pairing',
        'DNA never changes',
        'The helix protects it from copying errors',
      ],
      correctIndex: 1,
      explanation:
        'Because pairing is strict, an unzipped strand uniquely specifies its partner — so each old strand templates a faithful new copy.',
    },
  ],
})
