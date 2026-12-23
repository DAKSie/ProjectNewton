import { ArrowLeft, Check, Play, Star } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'

import { Reveal } from '@/components/ui'
import { Stars } from '@/features/simulations/components/Stars'
import { difficultyLabel } from '@/features/simulations/engine/difficulty'
import { getSimulationsBySubject } from '@/features/simulations/registry'
import { getSubject } from '@/features/subjects/data/subjects'
import { cn } from '@/lib/utils'
import { starsFor, useProgressStore } from '@/stores/progressStore'

/**
 * A world's level map: numbered stops along a dashed path, each a big
 * pressable card with its stars. The first level that still has stars to win
 * is marked "Play next" so a child always knows where to go.
 */
export default function SubjectDetailPage() {
  const { subjectId } = useParams()
  const subject = getSubject(subjectId)
  const missions = useProgressStore((s) => s.missions)

  // Unknown subject slug → treat as a 404 rather than rendering a broken page.
  if (!subject) return <Navigate to="/404" replace />

  const levels = getSimulationsBySubject(subject.id)
  const stars = levels.map((l) => starsFor(missions, l.id))
  const nextIndex = stars.findIndex((s) => s < 3)
  const earned = stars.reduce((a, b) => a + b, 0)

  return (
    <div className="container-page max-w-3xl pb-12">
      <Reveal>
        <header
          className={cn(
            'border-line text-on-color rounded-card shadow-brutal mt-4 mb-8 border-[3px] p-4 sm:p-6',
            subject.color,
          )}
        >
          <div className="flex items-center gap-3">
            <Link
              to="/subjects"
              aria-label="All worlds"
              className="focus-ring border-line bg-surface-raised text-ink rounded-field pressable shadow-brutal-sm flex size-12 shrink-0 items-center justify-center border-2"
            >
              <ArrowLeft className="size-6" strokeWidth={2.5} />
            </Link>
            <span className="border-line bg-surface-raised text-ink rounded-field hidden size-14 items-center justify-center border-2 sm:flex">
              <subject.icon className="size-7" strokeWidth={2.25} aria-hidden />
            </span>
            <div className="min-w-0">
              <h1 className="text-headline sm:text-5xl">{subject.name}</h1>
              <p className="text-body font-bold">{subject.tagline}</p>
            </div>
          </div>
          <p className="text-body mt-3 hidden font-medium sm:block">{subject.description}</p>
          <p className="font-display mt-4 flex items-center gap-2 text-xl font-semibold">
            <Star className="size-6 fill-[#ffd23f]" strokeWidth={2.5} aria-hidden />
            {earned} / {levels.length * 3} stars
          </p>
        </header>
      </Reveal>

      {levels.length === 0 ? (
        <p className="brutal rounded-card p-8 text-center font-bold">New levels are on the way!</p>
      ) : (
        <ol className="relative flex flex-col gap-5" aria-label={`${subject.name} levels`}>
          {/* The path: a dashed line running through every level stop. */}
          <span
            aria-hidden
            className="border-line absolute top-8 bottom-8 left-8 border-l-4 border-dashed sm:left-10"
          />
          {levels.map((level, i) => {
            const isNext = i === nextIndex
            const complete = stars[i] === 3
            return (
              <li key={level.id} className="relative">
                <Link
                  to={`/subjects/${subject.id}/simulations/${level.id}`}
                  className="group focus-ring rounded-card flex items-center gap-4"
                >
                  <span
                    className={cn(
                      'border-line font-display shadow-brutal relative z-10 flex size-16 shrink-0 items-center justify-center rounded-full border-[3px] text-2xl font-bold transition-transform group-hover:scale-105 group-active:scale-95 sm:size-20 sm:text-3xl',
                      complete
                        ? cn(subject.color, 'text-on-color')
                        : isNext
                          ? 'bg-highlight text-on-color'
                          : 'bg-surface-raised',
                    )}
                  >
                    {complete ? <Check className="size-8" strokeWidth={3.5} /> : i + 1}
                    {isNext && (
                      <span className="border-line bg-ink text-surface font-display absolute -top-3 -right-4 rotate-6 rounded-full border-2 px-2 py-0.5 text-xs font-bold whitespace-nowrap">
                        Play next
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'brutal rounded-card pressable flex min-w-0 flex-1 items-center gap-3 p-3 sm:p-4',
                      isNext && 'ring-highlight ring-4',
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="font-display block text-lg leading-tight font-semibold sm:text-xl">
                        {level.title}
                      </span>
                      <span className="text-caption text-ink-muted mt-1 flex flex-wrap items-center gap-x-3">
                        <Stars count={stars[i] ?? 0} size="sm" className="text-ink" />
                        {difficultyLabel[level.difficulty]}
                      </span>
                    </span>
                    <span className="border-line bg-highlight text-on-color rounded-full border-2 p-2">
                      <Play className="size-5 fill-current" strokeWidth={2.5} aria-hidden />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
