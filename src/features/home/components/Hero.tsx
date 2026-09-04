import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'

import { LinkButton } from '@/components/ui'
import { subjects } from '@/features/subjects/data/subjects'
import { easeFluid } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function Hero() {
  const reduce = useReducedMotion()

  const stagger = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.7,
            delay: 0.1 + i * 0.12,
            ease: easeFluid,
          },
        }

  return (
    <section className="relative overflow-hidden">
      {/* Ambient background: soft gradient orbs, no imagery needed */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-40 left-1/4 size-[34rem] rounded-full bg-violet-500/15 blur-[120px]" />
        <div className="absolute top-20 right-1/5 size-[28rem] rounded-full bg-cyan-500/15 blur-[120px]" />
        <div className="absolute -bottom-24 left-1/2 size-[24rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      <div className="container-page relative flex flex-col items-center pt-16 pb-20 text-center sm:pt-24">
        <motion.div {...stagger(0)}>
          <span className="glass text-ink-muted mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm">
            <Sparkles className="text-accent size-3.5" />
            The virtual science laboratory
          </span>
        </motion.div>

        <motion.h1 {...stagger(1)} className="text-display mb-6 max-w-3xl text-balance sm:text-6xl">
          Run experiments your classroom{' '}
          <span className="bg-gradient-to-r from-violet-500 via-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            never could
          </span>
        </motion.h1>

        <motion.p
          {...stagger(2)}
          className="text-ink-muted mb-10 max-w-xl text-lg leading-relaxed text-balance"
        >
          Interactive physics, chemistry, biology, and earth science — in your browser. No lab fees,
          no broken beakers, no limits on curiosity.
        </motion.p>

        <motion.div {...stagger(3)} className="flex flex-wrap items-center justify-center gap-3">
          <LinkButton to="/subjects" size="lg">
            Explore subjects
            <ArrowRight className="size-4" />
          </LinkButton>
          <LinkButton to="/subjects/physics" variant="secondary" size="lg">
            Start with Physics
          </LinkButton>
        </motion.div>

        {/* Floating subject chips give the hero life without fake screenshots */}
        <motion.div
          {...stagger(4)}
          className="mt-16 flex flex-wrap items-center justify-center gap-4"
        >
          {subjects.map((subject, i) => (
            <div
              key={subject.id}
              className="glass animate-float flex items-center gap-2.5 rounded-2xl px-4 py-2.5 shadow-lg shadow-black/[0.04]"
              style={{ animationDelay: `${i * 1.2}s` }}
            >
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-lg bg-gradient-to-br text-white',
                  subject.gradient,
                )}
              >
                <subject.icon className="size-3.5" />
              </span>
              <span className="text-sm font-medium">{subject.name}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
