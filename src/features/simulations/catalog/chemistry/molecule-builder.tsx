import atomSymbolArt from '@/assets/art/atom-symbol.svg?raw'
import * as THREE from 'three'

import {
  CPK_COLOR,
  MOLECULES,
  VDW_RADIUS,
  type MoleculeModel,
} from '@/features/simulations/catalog/chemistry/data/molecules'
import {
  createThreeRenderer,
  disposeGroup,
  outlined,
  toonRamp,
} from '@/features/simulations/engine/three'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Molecule Builder — real molecules in 3D. Every structure is a PubChem 3D
 * conformer (see data/molecules.ts), so bond lengths, angles, and bond orders
 * are the real ones. Rendered in the app's cartoon style: flat toon shading
 * with thick ink outlines. Drag to turn a molecule over.
 */

interface MoleculeState {
  angle: number
}

type MoleculeParams = {
  molecule: string
  style: string
  spin: number
}

/*
 * Table salt is a crystal, not a molecule: a lattice of Na⁺ and Cl⁻ ions
 * 2.82 Å apart (half the measured 5.64 Å lattice constant). Built here as a
 * 3×3×3 block; ionic radii are Shannon's (Na⁺ 1.02 Å, Cl⁻ 1.81 Å).
 */
function saltCrystal(): MoleculeModel {
  const atoms: MoleculeModel['atoms'] = []
  const bonds: MoleculeModel['bonds'] = []
  const index = (i: number, j: number, k: number) => i * 9 + j * 3 + k
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        atoms.push([(i + j + k) % 2 ? 'Cl' : 'Na', (i - 1) * 2.82, (j - 1) * 2.82, (k - 1) * 2.82])
        if (i < 2) bonds.push([index(i, j, k), index(i + 1, j, k), 1])
        if (j < 2) bonds.push([index(i, j, k), index(i, j + 1, k), 1])
        if (k < 2) bonds.push([index(i, j, k), index(i, j, k + 1), 1])
      }
  return {
    name: 'Table salt (crystal)',
    formula: 'NaCl',
    cid: 5234,
    blurb: 'Not a molecule at all — a crystal of ions.',
    atoms,
    bonds,
  }
}

const MODELS: Record<string, MoleculeModel> = { ...MOLECULES, salt: saltCrystal() }

/** PubChem CPK colors (from its periodic table) for the two salt ions. */
const COLORS: Record<string, number> = { ...CPK_COLOR, Na: 0xab5cf2, Cl: 0x1ff01f }
const SPACE_RADIUS: Record<string, number> = { ...VDW_RADIUS, Na: 1.02, Cl: 1.81 }

const OUTLINE = 0.07 // Å of ink around every shape

/** Rebuild the molecule when the selection or style changes. */
function buildMolecule(
  group: THREE.Group,
  model: MoleculeModel,
  spaceFilling: boolean,
  ramp: THREE.Texture,
) {
  disposeGroup(group)
  const ionic = model.formula === 'NaCl'

  for (const [element, x, y, z] of model.atoms) {
    const vdw = SPACE_RADIUS[element] ?? 1.5
    const r = spaceFilling ? vdw : ionic ? vdw * 0.45 : vdw * 0.3
    const atom = outlined(
      new THREE.SphereGeometry(r, 32, 20),
      COLORS[element] ?? 0xff69b4,
      ramp,
      (r + OUTLINE) / r,
    )
    atom.position.set(x, y, z)
    group.add(atom)
  }
  if (spaceFilling) return

  const up = new THREE.Vector3(0, 1, 0)
  for (const [ai, bi, order] of model.bonds) {
    const pa = model.atoms[ai]!
    const pb = model.atoms[bi]!
    const a = new THREE.Vector3(pa[1], pa[2], pa[3])
    const b = new THREE.Vector3(pb[1], pb[2], pb[3])
    const dir = new THREE.Vector3().subVectors(b, a)
    const length = dir.length()
    dir.normalize()
    // Double/triple bonds: parallel sticks, offset sideways.
    const side = new THREE.Vector3()
      .crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up)
      .normalize()
    const radius = ionic ? 0.05 : order > 1 ? 0.075 : 0.11
    for (let n = 0; n < order; n++) {
      const offset = (n - (order - 1) / 2) * 0.22
      const stick = outlined(
        new THREE.CylinderGeometry(radius, radius, length, 12),
        ionic ? 0x9a9a9a : 0xdedede,
        ramp,
        (radius + OUTLINE * 0.6) / radius,
      )
      stick.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(side, offset)
      stick.quaternion.setFromUnitVectors(up, dir)
      // Outline hull must not lengthen the stick into the atoms: scale x/z only.
      stick.children[1]!.scale.set(
        (radius + OUTLINE * 0.6) / radius,
        1,
        (radius + OUTLINE * 0.6) / radius,
      )
      group.add(stick)
    }
  }
}

export default defineSimulation<MoleculeState, MoleculeParams>({
  id: 'molecule-builder',
  subjectId: 'chemistry',
  title: 'Molecule Builder',
  summary:
    'Turn real molecules over in 3D — from water to caffeine — with their true shapes and bonds.',
  description:
    'Every molecule here is a real 3D structure from PubChem. Spin it, switch to space-filling, and see why shape matters: bent water, flat benzene, and the caffeine in your cocoa.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'select',
      id: 'molecule',
      label: 'Molecule',
      defaultValue: 'water',
      options: Object.entries(MODELS).map(([value, m]) => ({
        value,
        label: `${m.name} ${m.formula}`,
        description: m.blurb,
      })),
    },
    {
      kind: 'select',
      id: 'style',
      label: 'Model style',
      defaultValue: 'ball-stick',
      options: [
        { value: 'ball-stick', label: 'Ball and stick', description: 'See every bond' },
        { value: 'space-filling', label: 'Space-filling', description: 'How big atoms really are' },
      ],
    },
    {
      kind: 'slider',
      id: 'spin',
      label: 'Spin speed',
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

  missions: [
    {
      id: 'double-bond',
      title: 'Find a molecule with a double bond',
      hint: 'A double bond is drawn as two sticks side by side. Try the gas you breathe out!',
      check: (_s, p) => Boolean(MODELS[p.molecule]?.bonds.some((b) => b[2] >= 2)),
    },
    {
      id: 'caffeine',
      title: 'Find the molecule in coffee and cola',
      hint: 'It keeps people awake. Look for C₈H₁₀N₄O₂.',
      check: (_s, p) => p.molecule === 'caffeine',
    },
    {
      id: 'space',
      title: 'See how big the atoms really are',
      hint: 'Switch the model style to space-filling.',
      check: (_s, p) => p.style === 'space-filling',
    },
  ],

  intro: {
    art: atomSymbolArt,
    hook: 'Explore real molecules in 3D!',
    steps: [
      { target: 'stage', text: 'Drag the molecule to turn it over.', doIt: true },
      { target: 'param:molecule', text: 'Pick another molecule.', doIt: true },
    ],
  },

  createRenderer: createThreeRenderer<MoleculeState, MoleculeParams>({
    cameraPosition: [0, 0, 12],
    fov: 40,
    setup({ scene }) {
      scene.add(new THREE.AmbientLight(0xffffff, 1.4))
      const key = new THREE.DirectionalLight(0xffffff, 2.2)
      key.position.set(4, 6, 8)
      scene.add(key)

      const group = new THREE.Group()
      scene.add(group)
      scene.userData.group = group
      scene.userData.builtKey = ''
      const ramp = toonRamp()
      scene.userData.ramp = ramp
      return () => {
        disposeGroup(group)
        ramp.dispose()
      }
    },
    update({ scene, camera, drag, overlay }, state, params) {
      const group = scene.userData.group as THREE.Group
      const key = `${params.molecule}/${params.style}`
      const model = MODELS[params.molecule] ?? MODELS.water!
      if (scene.userData.builtKey !== key) {
        buildMolecule(
          group,
          model,
          params.style === 'space-filling',
          scene.userData.ramp as THREE.Texture,
        )
        scene.userData.builtKey = key
        // Frame the whole molecule: camera distance from its bounding radius.
        const radius = Math.max(
          2,
          ...model.atoms.map(([el, x, y, z]) => Math.hypot(x, y, z) + (SPACE_RADIUS[el] ?? 1.5)),
        )
        camera.position.set(0, 0, radius * 3.1)
        camera.lookAt(0, 0, 0)
        overlay.innerHTML = ''
        const title = document.createElement('div')
        title.className = 'font-display text-xl'
        title.textContent = `${model.name} · ${model.formula}`
        const count = document.createElement('div')
        count.className = 'text-ink-muted text-sm'
        count.textContent = `${model.atoms.length} atoms — drag to turn it`
        overlay.append(title, count)
      }
      group.rotation.y = state.angle + drag.y
      group.rotation.x = drag.x + Math.sin(state.angle * 0.4) * 0.2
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
        and the other straight? Switch to table salt: why is calling NaCl a “molecule” technically
        wrong? (It is a crystal lattice of ions — no single unit.)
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
