import type { AnySimulationDefinition, Difficulty } from '@/features/simulations/engine/types'
import type { SubjectId } from '@/features/subjects/types'

/**
 * The simulation catalog. Adding a simulation to SciLab is exactly one entry
 * here plus one definition file in `catalog/` — the entry gives it a route
 * (/subjects/:subjectId/simulations/:id), a card on its subject page, a
 * sidebar link, and search visibility.
 *
 * Metadata is eager (cards and navigation need it immediately); the
 * definition — physics, renderer, quiz, and any heavy dependencies like
 * three.js — loads lazily only when the simulation is opened.
 */
export interface SimulationEntry {
  /** URL segment, unique across the whole registry. */
  id: string
  subjectId: SubjectId
  title: string
  summary: string
  difficulty: Difficulty
  load: () => Promise<{ default: AnySimulationDefinition }>
}

export const simulations: SimulationEntry[] = [
  /* ---- Physics ---- */
  {
    id: 'projectile-motion',
    subjectId: 'physics',
    title: 'Projectile Motion',
    summary:
      'Launch a projectile, tune its speed and angle, and watch the parabola — with live height and velocity graphs.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/projectile-motion'),
  },

  /* ---- Chemistry ---- */
  {
    id: 'states-of-matter',
    subjectId: 'chemistry',
    title: 'States of Matter',
    summary:
      'Heat a substance from frozen solid to boiling gas and watch its particles change behavior live.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/chemistry/states-of-matter'),
  },
  {
    id: 'molecule-builder',
    subjectId: 'chemistry',
    title: 'Molecule Builder',
    summary:
      'Assemble and inspect real molecules in 3D — real bond angles, CPK colors, ball-and-stick or space-filling.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/chemistry/molecule-builder'),
  },
  {
    id: 'chemical-reactions',
    subjectId: 'chemistry',
    title: 'Chemical Reactions',
    summary:
      'Watch A + B → AB happen collision by collision, and see how temperature and activation energy control the rate.',
    difficulty: 'intermediate',
    load: () => import('@/features/simulations/catalog/chemistry/chemical-reactions'),
  },
  {
    id: 'acid-base',
    subjectId: 'chemistry',
    title: 'Acid Base Simulator',
    summary:
      'Run a live titration: drip base into acid, watch the indicator change, and catch the pH jump at equivalence.',
    difficulty: 'intermediate',
    load: () => import('@/features/simulations/catalog/chemistry/acid-base'),
  },
  {
    id: 'gas-laws',
    subjectId: 'chemistry',
    title: 'Gas Laws',
    summary:
      'Squeeze a gas with a piston, heat it, add molecules — and watch measured pressure track PV = nRT live.',
    difficulty: 'intermediate',
    load: () => import('@/features/simulations/catalog/chemistry/gas-laws'),
  },
  {
    id: 'periodic-table',
    subjectId: 'chemistry',
    title: 'Periodic Table Explorer',
    summary:
      'Scrub through the first 20 elements and watch electron shells fill — 2, 8, 8 — as the Bohr atom rebuilds live.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/chemistry/periodic-table'),
  },

  /* ---- Biology ---- */
  {
    id: 'human-anatomy',
    subjectId: 'biology',
    title: 'Human Anatomy',
    summary:
      'Explore the major organs of the human body — hover to identify each one and watch the heart beat in real time.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/biology/human-anatomy'),
  },
  {
    id: 'cell-explorer',
    subjectId: 'biology',
    title: 'Cell Explorer',
    summary:
      'Tour an animal or plant cell organelle by organelle — hover to learn each job, zoom in for a closer look.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/biology/cell-explorer'),
  },
  {
    id: 'dna-explorer',
    subjectId: 'biology',
    title: 'DNA Explorer',
    summary:
      'Rotate a 3D DNA double helix, read the A–T / G–C base pairing, and unzip the strands like a replication fork.',
    difficulty: 'intermediate',
    load: () => import('@/features/simulations/catalog/biology/dna-explorer'),
  },
  {
    id: 'organ-systems',
    subjectId: 'biology',
    title: 'Organ Systems',
    summary:
      'Switch between the circulatory, respiratory, digestive, nervous, and skeletal systems and watch each one flow.',
    difficulty: 'beginner',
    load: () => import('@/features/simulations/catalog/biology/organ-systems'),
  },
  {
    id: 'photosynthesis',
    subjectId: 'biology',
    title: 'Photosynthesis',
    summary:
      'Adjust light, CO₂, and temperature and watch a leaf convert them into glucose and oxygen — rate set by the limiting factor.',
    difficulty: 'intermediate',
    load: () => import('@/features/simulations/catalog/biology/photosynthesis'),
  },
  {
    id: 'food-chain',
    subjectId: 'biology',
    title: 'Food Chain',
    summary:
      'Explore the 10% energy rule and watch a rabbit–fox population cycle rise and crash in a live predator–prey model.',
    difficulty: 'intermediate',
    load: () => import('@/features/simulations/catalog/biology/food-chain'),
  },
]

export function getSimulationsBySubject(subjectId: SubjectId): SimulationEntry[] {
  return simulations.filter((s) => s.subjectId === subjectId)
}

export function getSimulation(
  subjectId: string | undefined,
  simulationId: string | undefined,
): SimulationEntry | undefined {
  return simulations.find((s) => s.subjectId === subjectId && s.id === simulationId)
}
