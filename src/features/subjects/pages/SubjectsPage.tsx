import { SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'

import { SimulationCard } from '@/components/lab'
import { Reveal, SearchInput } from '@/components/ui'
import { simulations } from '@/features/simulations/registry'
import { SubjectCard } from '@/features/subjects/components/SubjectCard'
import { getSubject, subjects } from '@/features/subjects/data/subjects'

const includes = (text: string, q: string) => text.toLowerCase().includes(q)

/** "Choose a world": the four subjects as big tiles, plus search across every level. */
export default function SubjectsPage() {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  const matchedSims = useMemo(
    () =>
      q
        ? simulations.filter(
            (s) =>
              includes(s.title, q) ||
              includes(s.summary, q) ||
              includes(getSubject(s.subjectId)?.name ?? '', q),
          )
        : [],
    [q],
  )

  const card = (sim: (typeof simulations)[number]) => {
    const subject = getSubject(sim.subjectId)
    if (!subject) return null
    return (
      <li key={sim.id}>
        <SimulationCard
          id={sim.id}
          title={sim.title}
          summary={sim.summary}
          subject={subject}
          difficulty={sim.difficulty}
          to={`/subjects/${subject.id}/simulations/${sim.id}`}
        />
      </li>
    )
  }

  return (
    <div className="container-page pt-6 pb-12">
      <Reveal>
        <h1 className="text-headline mb-2 sm:text-5xl">Choose a world</h1>
        <p className="text-ink-muted mb-6 font-bold">
          Each world has levels. Win stars by finishing missions!
        </p>
      </Reveal>

      {!q && (
        <ul className="mb-10 grid grid-cols-2 gap-4 sm:gap-6 [&>li:last-child:nth-child(odd)]:col-span-2">
          {subjects.map((subject) => (
            <li key={subject.id}>
              <SubjectCard subject={subject} />
            </li>
          ))}
        </ul>
      )}

      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Find a level… try “pendulum”"
        className="mb-6 max-w-lg"
      />

      {q && matchedSims.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{matchedSims.map(card)}</ul>
      )}

      {/* Never a dead end: a miss still offers something to play. */}
      {q && matchedSims.length === 0 && (
        <>
          <div className="brutal rounded-card mb-6 flex items-center gap-3 p-4">
            <SearchX className="size-7 shrink-0" />
            <p className="font-bold">No level called “{query}” yet. How about one of these?</p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {simulations.slice(0, 3).map(card)}
          </ul>
        </>
      )}
    </div>
  )
}
