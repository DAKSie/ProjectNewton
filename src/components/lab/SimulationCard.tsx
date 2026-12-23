import { ArrowUpRight, Hourglass, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge, Card, Icon } from '@/components/ui'
import { Stars } from '@/features/simulations/components/Stars'
import { difficultyBadgeVariant, difficultyLabel } from '@/features/simulations/engine/difficulty'
import type { Difficulty } from '@/features/simulations/engine/types'
import { SubjectIcon } from '@/features/subjects/components/SubjectIcon'
import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'
import { isMastered, starsFor, useProgressStore } from '@/stores/progressStore'

interface SimulationCardProps {
  /** Registry id; enables the visited / quiz-progress readout. */
  id?: string
  title: string
  summary: string
  subject: Subject
  difficulty?: Difficulty
  /** Route to the simulation. Omit for not-yet-available entries. */
  to?: string
  className?: string
}

/** Card for a single simulation, tagged with its subject identity and the student's progress. */
export function SimulationCard({
  id,
  title,
  summary,
  subject,
  difficulty,
  to,
  className,
}: SimulationCardProps) {
  const available = Boolean(to)
  const stars = useProgressStore((s) => (id ? starsFor(s.missions, id) : 0))
  const aced = useProgressStore((s) => (id ? isMastered(s.quizBest[id]) : false))

  const body = (
    <Card interactive={available} className={cn('group flex h-full flex-col', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <SubjectIcon subject={subject} />
        <span className="flex flex-wrap items-center justify-end gap-2">
          {difficulty && (
            <Badge variant={difficultyBadgeVariant[difficulty]}>
              {difficultyLabel[difficulty]}
            </Badge>
          )}
          {!available && (
            <Badge variant="warning">
              <Icon icon={Hourglass} size="xs" />
              Coming soon
            </Badge>
          )}
        </span>
      </div>
      <h3 className="text-title mb-1.5">{title}</h3>
      <p className="text-caption text-ink-muted mb-4 flex-1">{summary}</p>

      <div className="border-line text-caption flex items-center justify-between gap-2 border-t-2 border-dashed pt-3 font-bold">
        <span className="flex items-center gap-2">
          <Stars count={stars} size="sm" />
          {aced && <Icon icon={Trophy} size="sm" className="text-warning" label="Quiz aced" />}
        </span>
        {available && (
          <Icon
            icon={ArrowUpRight}
            size="md"
            className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        )}
      </div>
    </Card>
  )

  if (!to) return body
  return (
    <Link to={to} className="focus-ring rounded-card block h-full" aria-label={`Open ${title}`}>
      {body}
    </Link>
  )
}
