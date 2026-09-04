import { ArrowUpRight, Hourglass } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge, Card, CardGlow, Icon } from '@/components/ui'
import { difficultyBadgeVariant, difficultyLabel } from '@/features/simulations/engine/difficulty'
import type { Difficulty } from '@/features/simulations/engine/types'
import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'

interface SimulationCardProps {
  title: string
  summary: string
  subject: Subject
  difficulty?: Difficulty
  /** Route to the simulation. Omit for not-yet-available entries. */
  to?: string
  className?: string
}

/** Card for a single simulation, tinted with its subject's identity. */
export function SimulationCard({
  title,
  summary,
  subject,
  difficulty,
  to,
  className,
}: SimulationCardProps) {
  const available = Boolean(to)

  const body = (
    <Card interactive={available} className={cn('group h-full', className)}>
      <CardGlow gradient={subject.gradient} />
      <div className="relative flex h-full flex-col">
        <div className="mb-4 flex items-start justify-between gap-3">
          <span
            className={cn(
              'rounded-field flex size-10 items-center justify-center bg-gradient-to-br text-white shadow-md',
              subject.gradient,
            )}
          >
            <Icon icon={subject.icon} size="md" />
          </span>
          <span className="flex items-center gap-2">
            {difficulty && (
              <Badge variant={difficultyBadgeVariant[difficulty]}>
                {difficultyLabel[difficulty]}
              </Badge>
            )}
            {available ? (
              <Icon
                icon={ArrowUpRight}
                size="md"
                className="text-ink-faint group-hover:text-ink transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            ) : (
              <Badge variant="warning">
                <Icon icon={Hourglass} size="xs" />
                Coming soon
              </Badge>
            )}
          </span>
        </div>
        <h3 className="text-title mb-1">{title}</h3>
        <p className="text-caption text-ink-muted leading-relaxed">{summary}</p>
      </div>
    </Card>
  )

  if (!to) return body
  return (
    <Link to={to} className="focus-ring rounded-card block h-full">
      {body}
    </Link>
  )
}
