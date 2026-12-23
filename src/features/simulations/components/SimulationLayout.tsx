import { ArrowLeft, CircleHelp } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Stars } from '@/features/simulations/components/Stars'
import { SubjectIcon } from '@/features/subjects/components/SubjectIcon'
import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'

interface SimulationLayoutProps {
  subject: Subject
  title: string
  /** 1-based position on the world map. */
  level: number
  stars: number
  /** One-line "what is this" shown under the title on wide screens. */
  summary?: string
  /** The stage (toolbar + canvas + action buttons). */
  children: ReactNode
  /** Goal card shown right under the stage. */
  mission?: ReactNode
  /** Controls / Graphs / Learn / Quiz. */
  tabs: ReactNode
  /** Drawn over the stage (the activity's intro card). */
  overlay?: ReactNode
  /** Replays the activity's introduction. */
  onHelp?: () => void
}

/**
 * The level screen, laid out like a game: a slim header (back to the map,
 * level name, stars), the stage, the current mission, then tabs. On phones
 * everything stacks so stage + mission fit the first screen of an iPhone SE;
 * from lg the mission and tabs move beside the stage.
 */
export function SimulationLayout({
  subject,
  title,
  level,
  stars,
  summary,
  children,
  mission,
  tabs,
  overlay,
  onHelp,
}: SimulationLayoutProps) {
  // Phones/tablets: once the stage scrolls away (the kid is at the controls),
  // it docks as a mini stage under the navbar so every change stays visible.
  // The slot keeps its height so the page never jumps.
  const slot = useRef<HTMLDivElement>(null)
  const [dock, setDock] = useState<number | null>(null)
  useEffect(() => {
    const el = slot.current
    if (!el) return
    const narrow = window.matchMedia('(max-width: 1023px)')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return
        const away =
          narrow.matches && entry.boundingClientRect.top < 0 && entry.intersectionRatio < 0.45
        setDock((current) => (away ? (current ?? el.offsetHeight) : null))
      },
      { threshold: [0, 0.45, 1] },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="container-wide pb-10">
      <header className="flex items-center gap-3 py-3">
        <Link
          to={`/subjects/${subject.id}`}
          aria-label={`Back to the ${subject.name} map`}
          className="focus-ring border-line bg-surface-raised rounded-field shadow-brutal-sm pressable flex size-12 shrink-0 items-center justify-center border-2"
        >
          <ArrowLeft className="size-6" strokeWidth={2.5} />
        </Link>
        <SubjectIcon subject={subject} className="hidden sm:flex" />
        <div className="min-w-0 flex-1">
          <p className="text-overline text-ink-muted font-display uppercase">
            {subject.name} · Level {level}
          </p>
          <h1 className="font-display line-clamp-2 text-xl leading-tight font-bold sm:text-3xl">
            {title}
          </h1>
          {summary && <p className="text-caption text-ink-muted hidden lg:block">{summary}</p>}
        </div>
        <Stars count={stars} className="hidden sm:inline-flex" />
        {onHelp && (
          <button
            type="button"
            onClick={onHelp}
            aria-label="How to play"
            title="How to play"
            className="focus-ring border-line bg-surface-raised rounded-field shadow-brutal-sm pressable flex size-12 shrink-0 items-center justify-center border-2"
          >
            <CircleHelp className="size-6" strokeWidth={2.5} />
          </button>
        )}
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-start lg:gap-6">
        <div ref={slot} style={dock !== null ? { height: dock } : undefined}>
          <div
            data-stage
            className={cn(
              'brutal rounded-card shadow-brutal-lg overflow-hidden',
              // `relative` and `fixed` must never be combined (cn() does not merge them).
              dock !== null ? 'stage-docked fixed inset-x-3 top-[70px] z-40' : 'relative',
            )}
          >
            {children}
            {overlay}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {mission}
          <div id="level-tabs" className="scroll-mt-20">
            {tabs}
          </div>
        </div>
      </div>
    </div>
  )
}
