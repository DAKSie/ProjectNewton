import { Atom, Calculator, Dna, FlaskConical, Globe2 } from 'lucide-react'

import type { Subject, SubjectId } from '@/features/subjects/types'

/*
 * The four launch subjects. This is real domain configuration (names, standard
 * curriculum areas, visual identity) — not placeholder content. Simulations
 * are registered separately in features/simulations/registry.ts.
 */
export const subjects: Subject[] = [
  {
    id: 'physics',
    name: 'Physics',
    tagline: 'Forces, fields, and motion',
    description:
      'Explore how things move and work — launch projectiles, swing pendulums, light up circuits, push crates, and find out what floats.',
    icon: Atom,
    topics: ['Mechanics', 'Waves & Sound', 'Electricity & Magnetism', 'Optics', 'Thermodynamics'],
    color: 'bg-physics',
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    tagline: 'Atoms, bonds, and reactions',
    description:
      'Run experiments no classroom would allow — build molecules in 3D, titrate acids, squeeze gases, and watch reactions happen collision by collision.',
    icon: FlaskConical,
    topics: ['Atomic Structure', 'Chemical Bonding', 'Stoichiometry', 'Acids & Bases', 'Kinetics'],
    color: 'bg-chemistry',
  },
  {
    id: 'biology',
    name: 'Biology',
    tagline: 'Cells, genes, and ecosystems',
    description:
      'Zoom from molecules to ecosystems — tour cells and DNA, explore the body’s organ systems, power a leaf, and model predator–prey populations.',
    icon: Dna,
    topics: ['Cell Biology', 'Genetics', 'Evolution', 'Human Physiology', 'Ecology'],
    color: 'bg-biology',
  },
  {
    id: 'earth-science',
    name: 'Earth Science',
    tagline: 'Planet, climate, and cosmos',
    description:
      'Model the systems that shape our planet and its place in space — orbits, moon phases, seasons, and the water cycle.',
    icon: Globe2,
    topics: ['Geology', 'Meteorology', 'Oceanography', 'Astronomy', 'Climate Systems'],
    color: 'bg-earth-science',
  },
  {
    id: 'math',
    name: 'Math',
    tagline: 'Numbers, shapes, and patterns',
    description:
      'See math instead of just reading it — share pizzas into fractions, build times tables from rows of apples, steer lines across a graph, and roll dice to discover chance.',
    icon: Calculator,
    topics: ['Fractions', 'Multiplication', 'Graphs & Algebra', 'Probability'],
    color: 'bg-math',
  },
]

export function getSubject(id: string | undefined): Subject | undefined {
  return subjects.find((s) => s.id === (id as SubjectId))
}
