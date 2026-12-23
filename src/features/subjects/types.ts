import type { LucideIcon } from 'lucide-react'

export type SubjectId = 'physics' | 'chemistry' | 'biology' | 'earth-science' | 'math'

export interface Subject {
  id: SubjectId
  name: string
  tagline: string
  description: string
  icon: LucideIcon
  /** Real curriculum areas covered by this subject (used for browsing/search). */
  topics: string[]
  /**
   * Per-subject identity: a flat background utility backed by a token in
   * styles/index.css (always paired with black content for contrast).
   */
  color: string
}
