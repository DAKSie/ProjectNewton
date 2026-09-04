import * as THREE from 'three'

import { createThreeRenderer } from '@/features/simulations/engine/three'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * DNA Explorer — a rotating 3D double helix built with the engine's Three.js
 * adapter (lightweight: instanced-free, a few dozen spheres and rungs). Bases
 * are CPK-style colored and paired A–T / G–C; the "unzip" toggle runs a
 * replication fork up and down the molecule.
 */

interface DnaState {
  ready: boolean
}

type DnaParams = {
  basePairs: number
  spin: number
  unzip: boolean
}

const RADIUS = 2.3
const RISE = 0.95
const TWIST = 0.5

const BASE_COLOR: Record<string, number> = {
  A: 0xe0563b,
  T: 0xf0c419,
  G: 0x2f9e44,
  C: 0x4f74c4,
}
const COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }
const BASES = ['A', 'T', 'G', 'C'] as const

interface Rung {
  left: THREE.Mesh
  right: THREE.Mesh
  bondL: THREE.Mesh
  bondR: THREE.Mesh
  baseLeft: string
}

/** Orient a unit-height cylinder to span from a to b. */
function orientBond(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const dir = new THREE.Vector3().subVectors(b, a)
  const len = dir.length()
  mesh.scale.set(1, len, 1)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
}

function buildHelix(scene: THREE.Scene, group: THREE.Group, count: number) {
  // Dispose any previous helix before rebuilding.
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose()
      ;(obj.material as THREE.Material).dispose()
    }
  })
  group.clear()

  const backboneGeo = new THREE.SphereGeometry(0.42, 20, 20)
  const bondGeo = new THREE.CylinderGeometry(0.13, 0.13, 1, 12)
  const strandMat = new THREE.MeshStandardMaterial({ color: 0xbfc7d4, roughness: 0.5 })
  const rungs: Rung[] = []

  for (let i = 0; i < count; i++) {
    const y = (i - (count - 1) / 2) * RISE
    const angle = i * TWIST
    const baseLeft = BASES[Math.floor(Math.random() * 4)]!
    const baseRight = COMPLEMENT[baseLeft]!

    const left = new THREE.Mesh(backboneGeo, strandMat)
    const right = new THREE.Mesh(backboneGeo, strandMat)
    group.add(left, right)

    const bondL = new THREE.Mesh(
      bondGeo,
      new THREE.MeshStandardMaterial({ color: BASE_COLOR[baseLeft]!, roughness: 0.4 }),
    )
    const bondR = new THREE.Mesh(
      bondGeo,
      new THREE.MeshStandardMaterial({ color: BASE_COLOR[baseRight]!, roughness: 0.4 }),
    )
    group.add(bondL, bondR)

    rungs.push({ left, right, bondL, bondR, baseLeft })
    // Position is set every frame in update() (so unzip can animate).
    void angle
    void y
  }

  scene.userData.rungs = rungs
  scene.userData.count = count
}

export default defineSimulation<DnaState, DnaParams>({
  id: 'dna-explorer',
  subjectId: 'biology',
  title: 'DNA Explorer',
  summary:
    'Rotate a 3D DNA double helix, read the A–T / G–C base pairing, and unzip the strands like a replication fork.',
  description:
    'A lightweight 3D double helix. Colored bases pair A–T and G–C down the ladder; toggle unzip to watch the strands separate the way they do during replication.',
  difficulty: 'intermediate',

  parameters: [
    {
      kind: 'slider',
      id: 'basePairs',
      label: 'Base pairs',
      min: 8,
      max: 26,
      step: 1,
      defaultValue: 16,
    },
    {
      kind: 'slider',
      id: 'spin',
      label: 'Rotation speed',
      min: 0,
      max: 3,
      step: 0.1,
      defaultValue: 0.7,
    },
    { kind: 'toggle', id: 'unzip', label: 'Unzip strands', defaultValue: false },
  ],
  resetOnParamChange: false,

  init: () => ({ ready: true }),
  step: (state) => state,

  createRenderer: createThreeRenderer<DnaState, DnaParams>({
    cameraPosition: [0, 0, 16],
    fov: 45,
    setup({ scene }) {
      scene.add(new THREE.AmbientLight(0xffffff, 0.85))
      const key = new THREE.DirectionalLight(0xffffff, 2)
      key.position.set(5, 6, 8)
      scene.add(key)
      const rim = new THREE.DirectionalLight(0x88aaff, 0.7)
      rim.position.set(-6, -3, -5)
      scene.add(rim)

      const group = new THREE.Group()
      scene.add(group)
      scene.userData.group = group
      scene.userData.builtCount = 0
    },
    update({ scene }, _state, params, time) {
      const group = scene.userData.group as THREE.Group
      if (scene.userData.builtCount !== params.basePairs) {
        buildHelix(scene, group, params.basePairs)
        scene.userData.builtCount = params.basePairs
      }

      const rungs = scene.userData.rungs as Rung[]
      const count = scene.userData.count as number
      // Replication fork position sweeps up and down when unzipping.
      const fork = params.unzip ? (Math.sin(time * 0.5) * 0.5 + 0.5) * count : 0

      const center = new THREE.Vector3()
      rungs.forEach((rung, i) => {
        const y = (i - (count - 1) / 2) * RISE
        const angle = i * TWIST
        const open = THREE.MathUtils.clamp(fork - i, 0, 1) // 0 closed → 1 fully split
        const spread = open * 2.4

        const lx = Math.cos(angle) * RADIUS + spread
        const lz = Math.sin(angle) * RADIUS
        const rx = Math.cos(angle + Math.PI) * RADIUS - spread
        const rz = Math.sin(angle + Math.PI) * RADIUS

        rung.left.position.set(lx, y, lz)
        rung.right.position.set(rx, y, rz)

        const leftPt = rung.left.position
        const rightPt = rung.right.position
        center.copy(leftPt).add(rightPt).multiplyScalar(0.5)

        // Hidden bonds when the pair has split apart.
        const visible = open < 0.98
        rung.bondL.visible = visible
        rung.bondR.visible = visible
        if (visible) {
          orientBond(rung.bondL, leftPt, center)
          orientBond(rung.bondR, center, rightPt)
        }
      })

      group.rotation.y = time * params.spin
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
        DNA is a <strong>double helix</strong> — two sugar–phosphate backbones (the grey beads)
        twisted around each other, joined by rungs of paired bases like a spiral ladder.
      </p>
      <p>
        The pairing is strict: <strong>A only bonds with T</strong> (red–yellow) and{' '}
        <strong>G only bonds with C</strong> (green–blue). Because the pairing is fixed, one strand
        completely determines the other.
      </p>
      <p>
        Toggle <strong>unzip</strong> to run a replication fork along the molecule. As the rungs
        break, each exposed strand becomes a template — exactly how a cell copies its DNA before
        dividing.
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
