import { Play, Star, Trophy } from 'lucide-react'

import { LinkButton } from '@/components/ui'
import { simulations } from '@/features/simulations/registry'
import { isMastered, starsFor, useProgressStore } from '@/stores/progressStore'

/**
 * The start screen: one giant Play button that always goes to the next level
 * worth playing (first one with stars left), plus the player's score. Kids
 * get one obvious thing to press instead of a page to read.
 */
export function Hero() {
  const missions = useProgressStore((s) => s.missions)
  const quizBest = useProgressStore((s) => s.quizBest)
  const stars = simulations.reduce((sum, s) => sum + starsFor(missions, s.id), 0)
  const trophies = simulations.filter((s) => isMastered(quizBest[s.id])).length
  const next = simulations.find((s) => starsFor(missions, s.id) < 3) ?? simulations[0]!
  const fresh = stars === 0

  return (
    <section className="border-line relative overflow-hidden border-b-[3px]">
      {/* Graph-paper backdrop: the lab notebook motif, no imagery needed. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(var(--ink) 1px, transparent 1px), linear-gradient(90deg, var(--ink) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="container-page relative flex flex-col items-center py-8 text-center sm:py-14">
        <p className="border-line bg-surface-raised rounded-field shadow-brutal-sm text-overline font-display mb-5 inline-block border-2 px-3 py-1.5 uppercase">
          The science playground
        </p>
        <h1 className="text-display mb-3 text-balance sm:text-7xl">
          Play with{' '}
          <span className="border-line bg-highlight text-on-color rounded-field shadow-brutal inline-block -rotate-2 border-[3px] px-2">
            real science
          </span>
        </h1>
        <p className="text-ink-muted mb-7 max-w-md text-lg font-bold">
          Launch, mix, grow, and orbit. Finish missions to win stars!
        </p>

        <LinkButton
          to={`/subjects/${next.subjectId}/simulations/${next.id}`}
          size="lg"
          className="h-20 w-full max-w-xs text-2xl"
        >
          <Play className="size-7 fill-current" strokeWidth={2.5} />
          {fresh ? 'Play' : 'Keep playing'}
        </LinkButton>
        <p className="text-caption text-ink-muted mt-3 font-bold">
          {fresh ? 'Starts with' : 'Next up:'} {next.title}
        </p>

        {/* Player card */}
        <dl className="brutal rounded-card mt-7 grid w-full max-w-xs grid-cols-2 divide-x-2 divide-[var(--line)]">
          <div className="flex flex-col items-center gap-0.5 p-3">
            <dt className="text-caption text-ink-muted font-bold">Stars</dt>
            <dd className="font-display flex items-center gap-1.5 text-2xl font-bold">
              <Star className="size-6 fill-[#ffd23f]" strokeWidth={2.5} aria-hidden />
              {stars}
              <span className="text-ink-muted text-base">/{simulations.length * 3}</span>
            </dd>
          </div>
          <div className="flex flex-col items-center gap-0.5 p-3">
            <dt className="text-caption text-ink-muted font-bold">Quiz trophies</dt>
            <dd className="font-display flex items-center gap-1.5 text-2xl font-bold">
              <Trophy className="text-warning size-6" strokeWidth={2.5} aria-hidden />
              {trophies}
              <span className="text-ink-muted text-base">/{simulations.length}</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
