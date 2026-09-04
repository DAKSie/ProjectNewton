import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge, Card, CardGlow, Icon } from '@/components/ui'
import { getSimulationsBySubject } from '@/features/simulations/registry'
import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'

interface SubjectCardProps {
  subject: Subject
}

export function SubjectCard({ subject }: SubjectCardProps) {
  const simCount = getSimulationsBySubject(subject.id).length

  return (
    <Link to={`/subjects/${subject.id}`} className="focus-ring rounded-card block h-full">
      <Card interactive padding="lg" className="group h-full">
        <CardGlow gradient={subject.gradient} />

        <div className="relative">
          <div className="mb-5 flex items-start justify-between">
            <span
              className={cn(
                'rounded-panel flex size-12 items-center justify-center bg-gradient-to-br text-white shadow-lg',
                subject.gradient,
              )}
            >
              <Icon icon={subject.icon} size="lg" />
            </span>
            <Icon
              icon={ArrowUpRight}
              size="md"
              className="text-ink-faint group-hover:text-ink transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>

          <h3 className="text-title mb-1">{subject.name}</h3>
          <p className="text-caption text-ink-faint mb-3">{subject.tagline}</p>
          <p className="text-caption text-ink-muted mb-5 leading-relaxed">{subject.description}</p>

          <div className="flex flex-wrap items-center gap-1.5">
            {subject.topics.slice(0, 3).map((topic) => (
              <Badge key={topic} variant="outline" className="tracking-normal normal-case">
                {topic}
              </Badge>
            ))}
            <span className="text-caption text-ink-faint px-1">
              {simCount === 0 ? 'Simulations coming soon' : `${simCount} simulations`}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  )
}
