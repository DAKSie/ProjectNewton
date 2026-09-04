import { Atom, Dna, FlaskConical, Globe2 } from 'lucide-react'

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
      'Explore how the universe moves — from projectile motion and orbital mechanics to waves, circuits, and electromagnetic fields.',
    icon: Atom,
    topics: ['Mechanics', 'Waves & Sound', 'Electricity & Magnetism', 'Optics', 'Thermodynamics'],
    gradient: 'from-violet-500 to-indigo-500',
    iconTint: 'text-violet-500 dark:text-violet-400',
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    tagline: 'Atoms, bonds, and reactions',
    description:
      'Run experiments no classroom would allow — balance reactions, build molecules, titrate acids, and watch equilibria shift in real time.',
    icon: FlaskConical,
    topics: ['Atomic Structure', 'Chemical Bonding', 'Stoichiometry', 'Acids & Bases', 'Kinetics'],
    gradient: 'from-cyan-500 to-teal-500',
    iconTint: 'text-cyan-500 dark:text-cyan-400',
  },
  {
    id: 'biology',
    name: 'Biology',
    tagline: 'Cells, genes, and ecosystems',
    description:
      'Zoom from molecules to ecosystems — walk through cell division, decode inheritance with Punnett squares, and model population dynamics.',
    icon: Dna,
    topics: ['Cell Biology', 'Genetics', 'Evolution', 'Human Physiology', 'Ecology'],
    gradient: 'from-emerald-500 to-green-500',
    iconTint: 'text-emerald-500 dark:text-emerald-400',
  },
  {
    id: 'earth-science',
    name: 'Earth Science',
    tagline: 'Planet, climate, and cosmos',
    description:
      'Model the systems that shape our planet — plate tectonics, the rock cycle, weather fronts, and the orbital dance of the solar system.',
    icon: Globe2,
    topics: ['Geology', 'Meteorology', 'Oceanography', 'Astronomy', 'Climate Systems'],
    gradient: 'from-amber-500 to-orange-500',
    iconTint: 'text-amber-500 dark:text-amber-400',
  },
]

export function getSubject(id: string | undefined): Subject | undefined {
  return subjects.find((s) => s.id === (id as SubjectId))
}
