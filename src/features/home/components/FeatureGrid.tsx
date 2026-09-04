import { Gauge, MonitorSmartphone, MousePointerClick, ShieldCheck } from 'lucide-react'

import { Card, Icon, Reveal } from '@/components/ui'

const features = [
  {
    icon: MousePointerClick,
    title: 'Truly interactive',
    body: 'Drag, tune, and replay. Every simulation responds in real time so cause and effect are impossible to miss.',
  },
  {
    icon: Gauge,
    title: 'Real models, real numbers',
    body: 'Simulations are built on the actual equations you study in class — not canned animations.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Works everywhere',
    body: 'Fully responsive and browser-based. A laptop in class or a phone on the bus both make a fine lab.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe to fail',
    body: 'Mix the wrong chemicals, overload the circuit, crash the orbit. Reset and try again — that is the point.',
  },
]

export function FeatureGrid() {
  return (
    <section className="container-page py-section" aria-labelledby="features-heading">
      <Reveal>
        <h2 id="features-heading" className="text-headline mb-3">
          A lab without limits
        </h2>
        <p className="text-ink-muted mb-12 max-w-xl text-lg">
          Designed for how people actually learn science: by poking at it.
        </p>
      </Reveal>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature, i) => (
          <Reveal key={feature.title} delay={i * 0.08}>
            <Card className="h-full">
              <Icon icon={feature.icon} size="lg" className="text-accent mb-4" />
              <h3 className="text-body mb-2 font-semibold">{feature.title}</h3>
              <p className="text-caption text-ink-muted leading-relaxed">{feature.body}</p>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
