import type { LucideIcon } from 'lucide-react'

export type SubjectId = 'physics' | 'chemistry' | 'biology' | 'earth-science'

export interface Subject {
  id: SubjectId
  name: string
  tagline: string
  description: string
  icon: LucideIcon
  /** Real curriculum areas covered by this subject (used for browsing/search). */
  topics: string[]
  /*
   * Per-subject visual identity, expressed as Tailwind class fragments so the
   * design system stays in one place and components remain purely structural.
   */
  gradient: string
  iconTint: string
}
