import { FlaskConical } from 'lucide-react'
import { Navigate, useParams } from 'react-router-dom'

import { SimulationCard } from '@/components/lab'
import { SidebarShell } from '@/components/layout/SidebarShell'
import { Badge, Card, Icon, Reveal } from '@/components/ui'
import { getSimulationsBySubject } from '@/features/simulations/registry'
import { getSubject } from '@/features/subjects/data/subjects'
import { cn } from '@/lib/utils'

/** Landing page for a single subject: overview, topics, and its simulations. */
export default function SubjectDetailPage() {
  const { subjectId } = useParams()
  const subject = getSubject(subjectId)

  // Unknown subject slug → treat as a 404 rather than rendering a broken page.
  if (!subject) return <Navigate to="/404" replace />

  const sims = getSimulationsBySubject(subject.id)

  return (
    <SidebarShell activeSubjectId={subject.id}>
      <Reveal>
        <Card padding="lg" className="mb-8 sm:p-10">
          <div
            className={cn(
              'absolute -top-24 -right-24 size-64 rounded-full bg-gradient-to-br opacity-[0.15] blur-3xl',
              subject.gradient,
            )}
            aria-hidden
          />
          <div className="relative">
            <span
              className={cn(
                'rounded-panel mb-5 flex size-14 items-center justify-center bg-gradient-to-br text-white shadow-lg',
                subject.gradient,
              )}
            >
              <Icon icon={subject.icon} size="lg" />
            </span>
            <h1 className="text-headline mb-2">{subject.name}</h1>
            <p className="text-body text-ink-muted max-w-2xl">{subject.description}</p>

            <div className="mt-6 flex flex-wrap gap-2">
              {subject.topics.map((topic) => (
                <Badge key={topic} variant="outline" className="tracking-normal normal-case">
                  {topic}
                </Badge>
              ))}
            </div>
          </div>
        </Card>
      </Reveal>

      <Reveal delay={0.1}>
        <section aria-labelledby="simulations-heading" className="pb-8">
          <h2 id="simulations-heading" className="text-title mb-4">
            Simulations
          </h2>

          {sims.length === 0 ? (
            <Card className="flex flex-col items-center gap-4 py-16 text-center">
              <span
                className={cn(
                  'rounded-panel flex size-12 items-center justify-center bg-gradient-to-br text-white opacity-80',
                  subject.gradient,
                )}
              >
                <Icon icon={FlaskConical} size="lg" />
              </span>
              <div>
                <p className="text-body mb-1 font-medium">The lab bench is being set up</p>
                <p className="text-caption text-ink-muted mx-auto max-w-sm leading-relaxed">
                  Interactive {subject.name.toLowerCase()} simulations are on the way. Check back
                  soon — the first experiments are in active development.
                </p>
              </div>
            </Card>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {sims.map((sim) => (
                <li key={sim.id}>
                  <SimulationCard
                    title={sim.title}
                    summary={sim.summary}
                    subject={subject}
                    difficulty={sim.difficulty}
                    to={`/subjects/${subject.id}/simulations/${sim.id}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </Reveal>
    </SidebarShell>
  )
}
