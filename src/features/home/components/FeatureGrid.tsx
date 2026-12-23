import { CircleHelp, FlaskConical, Lightbulb, Star } from 'lucide-react'

import { Icon } from '@/components/ui'
import { cn } from '@/lib/utils'

/*
 * How to play — the Predict–Observe–Explain loop used in science teaching,
 * in four words with icons. Kids skip paragraphs, so each step is one line.
 */
const steps = [
  { icon: CircleHelp, title: 'Guess', body: 'What will happen?', color: 'bg-highlight' },
  { icon: FlaskConical, title: 'Try it', body: 'Change one thing.', color: 'bg-chemistry' },
  { icon: Lightbulb, title: 'Find out', body: 'Read the graph.', color: 'bg-physics' },
  { icon: Star, title: 'Win stars', body: 'Finish missions.', color: 'bg-biology' },
]

export function FeatureGrid() {
  return (
    <section className="container-page py-10 sm:py-14" aria-labelledby="how-heading">
      <h2 id="how-heading" className="text-headline mb-5">
        How to play
      </h2>
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
        {steps.map((step, i) => (
          <li key={step.title} className="brutal rounded-card flex flex-col gap-2 p-3 sm:p-4">
            <span className="flex items-center justify-between">
              <span
                className={cn(
                  'border-line text-on-color rounded-field flex size-11 items-center justify-center border-2',
                  step.color,
                )}
              >
                <Icon icon={step.icon} size="lg" />
              </span>
              <span className="font-display text-3xl font-bold opacity-25" aria-hidden>
                {i + 1}
              </span>
            </span>
            <h3 className="text-title">{step.title}</h3>
            <p className="text-caption text-ink-muted font-bold">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
