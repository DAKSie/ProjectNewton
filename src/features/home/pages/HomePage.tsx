import { ArrowRight } from 'lucide-react'

import { LinkButton, Reveal } from '@/components/ui'
import { FeatureGrid } from '@/features/home/components/FeatureGrid'
import { Hero } from '@/features/home/components/Hero'
import { SubjectCard } from '@/features/subjects/components/SubjectCard'
import { subjects } from '@/features/subjects/data/subjects'

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* Subject showcase */}
      <section className="container-page py-12" aria-labelledby="subjects-heading">
        <Reveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="subjects-heading" className="text-headline mb-3">
                Four disciplines, one lab
              </h2>
              <p className="text-ink-muted max-w-xl text-lg">
                Every subject gets the same treatment: real models, beautiful visuals, and controls
                you can actually play with.
              </p>
            </div>
            <LinkButton to="/subjects" variant="ghost" size="sm">
              View all
              <ArrowRight className="size-4" />
            </LinkButton>
          </div>
        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2">
          {subjects.map((subject, i) => (
            <Reveal key={subject.id} delay={i * 0.06}>
              <SubjectCard subject={subject} />
            </Reveal>
          ))}
        </div>
      </section>

      <FeatureGrid />

      {/* Closing CTA */}
      <section className="container-page pb-8">
        <Reveal>
          <div className="glass rounded-card relative overflow-hidden px-8 py-16 text-center sm:py-20">
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-cyan-500/10"
              aria-hidden
            />
            <div className="relative">
              <h2 className="text-headline mb-4 text-balance">
                Science is better when you can touch it
              </h2>
              <p className="text-ink-muted mx-auto mb-8 max-w-md text-lg">
                Pick a subject and see for yourself. The lab is always open.
              </p>
              <LinkButton to="/subjects" size="lg">
                Open the lab
                <ArrowRight className="size-4" />
              </LinkButton>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
