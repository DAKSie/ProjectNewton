import type { BadgeVariant } from '@/components/ui'
import type { Difficulty } from '@/features/simulations/engine/types'

export const difficultyLabel: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

export const difficultyBadgeVariant: Record<Difficulty, BadgeVariant> = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'danger',
}
