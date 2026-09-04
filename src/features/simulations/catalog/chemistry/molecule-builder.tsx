import * as THREE from 'three'

import { createThreeRenderer } from '@/features/simulations/engine/three'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Molecule Builder — 3D ball-and-stick / space-filling models rendered with
 * the engine's Three.js adapter. Geometry comes from real bond lengths (Å)
 * and VSEPR angles; colors follow the CPK convention.
 */

interface AtomSpec {
  element: string
  position: [number, number, number]
}

interface MoleculeSpec {
  name: string
  formula: string
  geometry: string
  atoms: AtomSpec[]
  bonds: Array<[number, number]>
}

const CPK: Record<string, { color: number; radius: number; vdw: number }> = {
  H: { color: 0xf0f0f0, radius: 0.3, vdw: 1.2 },
  C: { color: 0x4a4a4a, radius: 0.5, vdw: 1.7 },
  N: { color: 0x3b6fd8, radius: 0.48, vdw: 1.55 },
  O: { color: 0xe2483d, radius: 0.47, vdw: 1.52 },
  Na: { color: 0xab5cf2, radius: 0.6, vdw: 2.27 },
  Cl: { color: 0x58c05e, radius: 0.62, vdw: 1.75 },
}

const T = 1.09 / Math.sqrt(3) // methane C–H component along each axis

const MOLECULES: Record<string, MoleculeSpec> = {
  water: {
    name: 'Water',
    formula: 'H₂O',
    geometry: 'Bent · 104.5°',
    atoms: [
      { element: 'O', position: [0, 0.2, 0] },
      { element: 'H', position: [0.76, -0.39, 0] },
      { element: 'H', position: [-0.76, -0.39, 0] },
    ],
    bonds: [
      [0, 1],
      [0, 2],
    ],
  },
  co2: {
    name: 'Carbon dioxide',
    formula: 'CO₂',
    geometry: 'Linear · 180°',
    atoms: [
      { element: 'C', position: [0, 0, 0] },
      { element: 'O', position: [1.16, 0, 0] },
      { element: 'O', position: [-1.16, 0, 0] },
    ],
    bonds: [
      [0, 1],
      [0, 2],
    ],
  },
  methane: {
    name: 'Methane',
    formula: 'CH₄',
    geometry: 'Tetrahedral · 109.5°',
    atoms: [
      { element: 'C', position: [0, 0, 0] },
      { element: 'H', position: [T, T, T] },
      { element: 'H', position: [T, -T, -T] },
      { element: 'H', position: [-T, T, -T] },
      { element: 'H', position: [-T, -T, T] },
    ],
    bonds: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
  },
  ammonia: {
    name: 'Ammonia',
    formula: 'NH₃',
    geometry: 'Trigonal pyramidal · 107°',
    atoms: [
      { element: 'N', position: [0, 0.25, 0] },
      { element: 'H', position: [0.94, -0.13, 0] },
      { element: 'H', position: [-0.47, -0.13, 0.81] },
      { element: 'H', position: [-0.47, -0.13, -0.81] },
    ],
    bonds: [
      [0, 1],
      [0, 2],
      [0, 3],
    ],
  },
  oxygen: {
    name: 'Oxygen',
    formula: 'O₂',
    geometry: 'Linear · double bond',
    atoms: [
      { element: 'O', position: [0.6, 0, 0] },
      { element: 'O', position: [-0.6, 0, 0] },
    ],
    bonds: [[0, 1]],
  },
  salt: {
    name: 'Sodium chloride (ion pair)',
    formula: 'NaCl',
    geometry: 'Ionic — no shared electrons',
    atoms: [
      { element: 'Na', position: [1.18, 0, 0] },
      { element: 'Cl', position: [-1.18, 0, 0] },
    ],
    bonds: [[0, 1]],
  },
}

interface MoleculeState {
  angle: number
}

type MoleculeParams = {
  molecule: string
  style: string
  spin: number
}

/** Rebuild the molecule group when the selection or style changes. */
function buildMolecule(group: THREE.Group, spec: MoleculeSpec, spaceFilling: boolean): void {
  group.clear()
  const scale = 1.6

  for (const atom of spec.atoms) {
    const info = CPK[atom.element]!
    const radius = spaceFilling ? info.vdw * 0.62 : info.radius
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius * scale, 32, 32),
      new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.35, metalness: 0.05 }),
    )
    mesh.position.set(...atom.position).multiplyScalar(scale)
    group.add(mesh)
  }

  if (!spaceFilling) {
    for (const [ai, bi] of spec.bonds) {
      const a = new THREE.Vector3(...spec.atoms[ai]!.position).multiplyScalar(scale)
      const b = new THREE.Vector3(...spec.atoms[bi]!.position).multiplyScalar(scale)
      const direction = new THREE.Vector3().subVectors(b, a)
      const bond = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09 * scale, 0.09 * scale, direction.length(), 16),
        new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.5 }),
      )
      bond.position.copy(a).add(b).multiplyScalar(0.5)
      bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
      group.add(bond)
    }
  }
}

export default defineSimulation<MoleculeState, MoleculeParams>({
  id: 'molecule-builder',
  subjectId: 'chemistry',
  title: 'Molecule Builder',
  summary:
    'Assemble and inspect real molecules in 3D — real bond angles, CPK colors, ball-and-stick or space-filling.',
  description:
    'Pick a molecule and inspect its true 3D shape: bond angles from VSEPR theory, CPK element colors, and a space-filling mode that shows how molecules actually pack.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'select',
      id: 'molecule',
      label: 'Molecule',
      defaultValue: 'water',
      options: Object.entries(MOLECULES).map(([value, spec]) => ({
        value,
        label: `${spec.name} — ${spec.formula}`,
        description: spec.geometry,
      })),
    },
    {
      kind: 'select',
      id: 'style',
      label: 'Model style',
      defaultValue: 'ball-stick',
      options: [
        { value: 'ball-stick', label: 'Ball and stick', description: 'Bonds visible' },
        { value: 'space-filling', label: 'Space-filling', description: 'True atomic volumes' },
      ],
    },
    {
      kind: 'slider',
      id: 'spin',
      label: 'Rotation speed',
      min: 0,
      max: 3,
      step: 0.1,
      defaultValue: 0.6,
    },
  ],
  resetOnParamChange: false,

  init: () => ({ angle: 0 }),
  step: (state, dt, params) => {
    state.angle += params.spin * dt
    return state
  },

  createRenderer: createThreeRenderer<MoleculeState, MoleculeParams>({
    cameraPosition: [0, 1.2, 7],
    setup({ scene }) {
      scene.add(new THREE.AmbientLight(0xffffff, 0.9))
      const key = new THREE.DirectionalLight(0xffffff, 2.2)
      key.position.set(4, 6, 5)
      scene.add(key)
      const rim = new THREE.DirectionalLight(0x99aaff, 0.8)
      rim.position.set(-5, -2, -4)
      scene.add(rim)

      const group = new THREE.Group()
      scene.add(group)
      scene.userData.group = group
      scene.userData.builtKey = ''
    },
    update({ scene }, state, params) {
      const group = scene.userData.group as THREE.Group
      const key = `${params.molecule}/${params.style}`
      if (scene.userData.builtKey !== key) {
        const spec = MOLECULES[params.molecule] ?? MOLECULES.water!
        buildMolecule(group, spec, params.style === 'space-filling')
        scene.userData.builtKey = key
      }
      group.rotation.y = state.angle
      group.rotation.x = Math.sin(state.angle * 0.4) * 0.25
    },
  }),

  formula: {
    name: 'The HONC bonding rule',
    formula: <span>H·1 &nbsp; O·2 &nbsp; N·3 &nbsp; C·4</span>,
    description:
      'A quick rule for how many covalent bonds each common element forms: hydrogen makes 1, oxygen 2, nitrogen 3, carbon 4. Check it against every molecule in the list.',
    variables: [
      { symbol: 'H', name: 'Hydrogen', unit: '1 bond' },
      { symbol: 'O', name: 'Oxygen', unit: '2 bonds' },
      { symbol: 'N', name: 'Nitrogen', unit: '3 bonds' },
      { symbol: 'C', name: 'Carbon', unit: '4 bonds' },
    ],
  },

  explanation: (
    <>
      <p>
        Molecules are not flat. Their 3D shapes follow <strong>VSEPR theory</strong>: electron pairs
        around an atom repel each other and spread out as far as possible.
      </p>
      <p>
        That is why methane is a perfect tetrahedron (109.5°), why ammonia is a squashed pyramid
        (its lone pair takes up room), and why water is bent at 104.5° (two lone pairs push the
        hydrogens together).
      </p>
      <p>
        Switch to space-filling mode to see molecules as they really are — overlapping electron
        clouds, not balls on sticks.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Discussion prompts:</strong> Water and CO₂ both have three atoms — why is one bent
        and the other straight? What does NaCl's “bond” actually represent, and why is calling it a
        molecule technically wrong?
      </p>
      <p>
        <strong>Key connection:</strong> water's bent shape is why it is polar, which is why it
        dissolves salt, why ice floats, and why microwaves heat food. Shape is destiny in chemistry.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'water-shape',
      prompt: 'Why is the water molecule bent instead of straight?',
      options: [
        'Hydrogen atoms repel each other',
        'Two lone electron pairs on oxygen push the O–H bonds together',
        'Gravity pulls the hydrogens down',
        'It is actually straight',
      ],
      correctIndex: 1,
      explanation:
        'Oxygen carries two non-bonding (lone) pairs. All four electron domains repel each other, squeezing the H–O–H angle from 109.5° down to 104.5°.',
    },
    {
      id: 'methane-angle',
      prompt: 'The H–C–H angle in methane is 109.5° because…',
      options: [
        'Four electron pairs spread as far apart as possible in 3D',
        'Carbon atoms are square',
        '109.5° is a right angle in chemistry',
        'The hydrogens attract each other',
      ],
      correctIndex: 0,
      explanation:
        'Four bonding pairs around carbon arrange into a tetrahedron — the 3D shape that maximizes their separation. 90° would only be the answer in a flat, 2D world.',
    },
    {
      id: 'honc',
      prompt: 'Using the HONC rule, how many hydrogen atoms bond to one nitrogen in ammonia?',
      options: ['1', '2', '3', '4'],
      correctIndex: 2,
      explanation: 'Nitrogen forms 3 bonds (HONC: H·1, O·2, N·3, C·4) — hence NH₃.',
    },
  ],
})
