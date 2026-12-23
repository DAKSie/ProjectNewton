import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { getSimulationsBySubject } from '@/features/simulations/registry'
import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'
import { starsFor, useProgressStore } from '@/stores/progressStore'

interface SubjectCardProps {
  subject: Subject
}

/** A world tile: big color block, icon, name, and how many stars are collected. */
export function SubjectCard({ subject }: SubjectCardProps) {
  const levels = getSimulationsBySubject(subject.id)
  const missions = useProgressStore((s) => s.missions)
  const stars = levels.reduce((sum, l) => sum + starsFor(missions, l.id), 0)
  const total = levels.length * 3
  const percent = total === 0 ? 0 : Math.round((stars / total) * 100)

  return (
    <Link
      to={`/subjects/${subject.id}`}
      className={cn(
        'group focus-ring border-line text-on-color rounded-card shadow-brutal pressable flex h-full flex-col gap-3 border-[3px] p-4 sm:p-5',
        subject.color,
      )}
    >
      <span className="border-line bg-surface-raised text-ink rounded-field flex size-12 items-center justify-center border-2 sm:size-14">
        <subject.icon className="size-6 sm:size-7" strokeWidth={2.25} aria-hidden />
      </span>
      <span className="flex-1">
        <span className="font-display block text-xl leading-tight font-bold sm:text-2xl">
          {subject.name}
        </span>
        <span className="text-caption hidden font-bold sm:block">{subject.tagline}</span>
      </span>

      <span className="flex items-center justify-between gap-2 font-bold">
        <span className="text-caption whitespace-nowrap">
          {levels.length} level{levels.length === 1 ? '' : 's'}
        </span>
        <span className="text-caption flex items-center gap-1 font-mono tabular-nums">
          <Star className="size-4 fill-[#ffd23f]" strokeWidth={2.5} aria-hidden />
          {stars}/{total}
        </span>
      </span>
      <span
        className="border-line bg-surface-raised block h-3 overflow-hidden rounded-full border-2"
        role="progressbar"
        aria-label={`${subject.name} stars collected`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span className="bg-highlight block h-full" style={{ width: `${percent}%` }} />
      </span>
    </Link>
  )
}
