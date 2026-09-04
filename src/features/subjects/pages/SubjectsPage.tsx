import { motion } from 'framer-motion'
import { SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Reveal, SearchInput } from '@/components/ui'
import { SubjectCard } from '@/features/subjects/components/SubjectCard'
import { subjects } from '@/features/subjects/data/subjects'

/** Subject browser: searchable grid of every subject in the catalog. */
export default function SubjectsPage() {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return subjects
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.topics.some((t) => t.toLowerCase().includes(q)),
    )
  }, [query])

  return (
    <div className="container-page">
      <Reveal>
        <div className="mb-10 max-w-2xl">
          <h1 className="text-headline mb-3">Browse subjects</h1>
          <p className="text-ink-muted mb-8 text-lg">
            Pick a discipline and start experimenting. Search by subject or topic — try
            &ldquo;optics&rdquo; or &ldquo;genetics&rdquo;.
          </p>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search subjects and topics…"
            className="max-w-md"
          />
        </div>
      </Reveal>

      {filtered.length > 0 ? (
        <motion.div layout className="grid gap-5 pb-8 sm:grid-cols-2">
          {filtered.map((subject, i) => (
            <Reveal key={subject.id} delay={i * 0.06}>
              <SubjectCard subject={subject} />
            </Reveal>
          ))}
        </motion.div>
      ) : (
        <div className="glass flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
          <SearchX className="text-ink-faint size-8" />
          <p className="font-medium">No subjects match “{query}”</p>
          <p className="text-ink-muted text-sm">
            Try a broader term like “physics” or a topic like “ecology”.
          </p>
        </div>
      )}
    </div>
  )
}
