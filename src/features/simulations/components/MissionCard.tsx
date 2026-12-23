import { ArrowRight, Lightbulb, PartyPopper, Target, Trophy } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { Button, LinkButton } from '@/components/ui'
import { Stars } from '@/features/simulations/components/Stars'
import type { AnySimulationDefinition } from '@/features/simulations/engine/types'
import { useProgressStore } from '@/stores/progressStore'

const NONE: string[] = []

interface MissionCardProps {
  definition: AnySimulationDefinition
  /** Where "Next level" goes once all missions are done. */
  next: { to: string; label: string }
  onQuiz?: () => void
}

/**
 * The level's goal, always in view under the stage: one mission at a time
 * (clear goal + a hint on request), stars for progress, and a celebration
 * the moment the simulation state proves a mission was solved.
 */
export function MissionCard({ definition, next, onQuiz }: MissionCardProps) {
  const missions = definition.missions ?? []
  const done = useProgressStore((s) => s.missions[definition.id] ?? NONE)
  const [hint, setHint] = useState(false)
  const [burst, setBurst] = useState<string[] | null>(null)

  // Celebrate missions completed now — not ones already done when the level opened.
  const seen = useRef(done)
  useEffect(() => {
    // One change can solve several missions at once (caffeine has double bonds!).
    const fresh = done.filter((id) => !seen.current.includes(id))
    seen.current = done
    if (fresh.length === 0) return
    setBurst(fresh)
    setHint(false)
    const timer = setTimeout(() => setBurst(null), 2400)
    return () => clearTimeout(timer)
  }, [done])

  if (missions.length === 0) return null
  const currentIndex = missions.findIndex((m) => !done.includes(m.id))
  const current = missions[currentIndex]
  const stars = Math.min(3, done.length)

  return (
    <section
      data-intro="mission"
      aria-labelledby="mission-heading"
      className="brutal rounded-card relative overflow-hidden"
    >
      <div className="border-line bg-highlight text-on-color flex items-center justify-between gap-2 border-b-2 px-4 py-2">
        <h2 id="mission-heading" className="text-overline uppercase">
          {current ? `Mission ${currentIndex + 1} of ${missions.length}` : 'Level complete!'}
        </h2>
        <Stars count={stars} />
      </div>

      {current ? (
        <div className="p-4">
          <p className="font-display flex items-start gap-2.5 text-xl leading-tight font-semibold">
            <Target className="text-danger mt-0.5 size-6 shrink-0" strokeWidth={2.5} aria-hidden />
            {current.title}
          </p>
          {hint ? (
            <p className="text-body bg-accent-soft border-line rounded-field mt-3 border-2 px-3 py-2">
              {current.hint}
            </p>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              icon={Lightbulb}
              onClick={() => setHint(true)}
              className="mt-2 -ml-2"
            >
              Need a hint?
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-4">
          <p className="font-display flex items-center gap-2.5 text-xl font-semibold">
            <PartyPopper className="size-6 shrink-0" strokeWidth={2.5} aria-hidden />
            All {missions.length} missions done!
          </p>
          <div className="flex flex-wrap gap-2">
            <LinkButton to={next.to} className="flex-1">
              {next.label}
              <ArrowRight className="size-5" strokeWidth={2.5} />
            </LinkButton>
            {onQuiz && (
              <Button variant="secondary" icon={Trophy} onClick={onQuiz} className="flex-1">
                Take the quiz
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Celebration: big, explicit, short — kids miss subtle feedback. Pinned to
          the bottom of the screen so it never covers the (possibly docked) stage
          where the kid is watching their result. Not tappable, so no mis-taps. */}
      {burst && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-3"
        >
          <div className="border-line bg-success-soft text-ink rounded-card shadow-brutal-lg animate-scale-in relative flex w-full max-w-md items-center gap-3 border-[3px] px-4 py-3">
            <span className="confetti" aria-hidden>
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ '--i': i } as CSSProperties} />
              ))}
            </span>
            <Stars count={stars} size="md" className="shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-xl leading-tight font-bold">
                {burst.length > 1 ? `${burst.length} missions complete!` : 'Mission complete!'}
              </p>
              {missions
                .filter((m) => burst.includes(m.id))
                .map((m) => (
                  <p key={m.id} className="text-caption truncate font-bold">
                    {m.title}
                  </p>
                ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
