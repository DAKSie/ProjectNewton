import { motion } from 'framer-motion'
import { Pointer } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/ui'
import type { IntroSpec, IntroStep } from '@/features/simulations/engine/types'

/*
 * Activity introductions, built from game-onboarding practice:
 *   - Ask, don't force: a title card offers "Show me how" or "I'll explore".
 *   - Learn by doing: coach marks point at the real control; "do it" steps
 *     advance when the kid uses it, not when they read about it.
 *   - Short and skippable: 2–3 steps, Skip/Esc always work, and an activity
 *     never auto-replays its intro once finished or skipped ("How to play"
 *     in the level header replays it on purpose).
 */

/** Hook card over the stage: the activity's art + one line + a choice. */
export function IntroCard({
  intro,
  title,
  onStart,
  onSkip,
}: {
  intro: IntroSpec
  title: string
  onStart: () => void
  onSkip: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onSkip()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onSkip])

  return (
    <div
      role="dialog"
      aria-labelledby="intro-hook"
      className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-3"
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        className="border-line bg-surface-raised rounded-card shadow-brutal-lg flex w-full max-w-sm flex-col items-center gap-1.5 border-[3px] p-4 text-center"
      >
        {/* Bundled, trusted SVG markup from src/assets/art. */}
        <span
          className="art size-16 sm:size-20"
          aria-hidden
          dangerouslySetInnerHTML={{ __html: intro.art }}
        />
        <p className="text-overline text-ink-muted font-display uppercase">{title}</p>
        <h2 id="intro-hook" className="font-display text-2xl leading-tight font-bold text-balance">
          {intro.hook}
        </h2>
        <div className="mt-2 flex w-full gap-2">
          <Button variant="secondary" size="sm" onClick={onSkip} className="flex-1">
            I’ll explore
          </Button>
          <Button size="sm" onClick={onStart} autoFocus className="flex-[1.4]">
            Show me how
          </Button>
        </div>
      </motion.div>
    </div>
  )
}

const PAD = 8

/**
 * Spotlight + speech bubble on the step's target ([data-intro="…"]). The
 * page stays fully playable underneath — nothing is blocked, only dimmed.
 */
export function Coach({
  steps,
  onStep,
  onDone,
}: {
  steps: IntroStep[]
  /** Lets the level switch tabs so the target is visible (e.g. Controls). */
  onStep?: (step: IntroStep) => void
  onDone: () => void
}) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [watching, setWatching] = useState(false)
  const step = steps[index]
  const next = useCallback(() => setIndex((i) => i + 1), [])

  useEffect(() => {
    if (!step) onDone()
    else onStep?.(step)
  }, [step, onStep, onDone])

  // Follow the target every frame (layout shifts, scrolling, tab switches).
  useEffect(() => {
    if (!step) return
    let frame = 0
    let scrolled = false
    const track = () => {
      const el = document.querySelector(`[data-intro="${step.target}"]`)
      const r = el?.getBoundingClientRect()
      if (el && r && r.width > 0) {
        if (!scrolled) {
          // Controls go just under the (docked) stage; everything else to the middle.
          const block = step.target.startsWith('param:') ? 'start' : 'center'
          el.scrollIntoView({ block, behavior: 'smooth' })
          scrolled = true
        }
        setRect((prev) =>
          prev &&
          prev.x === r.x &&
          prev.y === r.y &&
          prev.width === r.width &&
          prev.height === r.height
            ? prev
            : r,
        )
      }
      frame = requestAnimationFrame(track)
    }
    track()
    return () => cancelAnimationFrame(frame)
  }, [step])

  // "Do it" steps: advance once the kid has used the highlighted control,
  // after a beat so they see what their action did.
  useEffect(() => {
    if (!step?.doIt) return
    const el = document.querySelector(`[data-intro="${step.target}"]`)
    if (!el) return
    let timer = 0
    const used = () => {
      setWatching(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        setWatching(false)
        next()
      }, 1400)
    }
    const events = ['input', 'click', 'pointerup'] as const
    events.forEach((e) => el.addEventListener(e, used))
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => el.removeEventListener(e, used))
    }
  }, [step, next])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  if (!step || !rect) return null

  // Bubble below the target when it fits, otherwise above it.
  const width = Math.min(340, window.innerWidth - 24)
  const left = Math.min(
    Math.max(12, rect.left + rect.width / 2 - width / 2),
    window.innerWidth - width - 12,
  )
  const below = rect.bottom + PAD + 170 < window.innerHeight
  const position = below
    ? { top: rect.bottom + PAD + 12 }
    : { bottom: window.innerHeight - rect.top + PAD + 12 }

  return (
    <div className="pointer-events-none fixed inset-0 z-[70]">
      {/* Spotlight: a hole in the dimmed page around the target. */}
      <div
        className="border-highlight absolute rounded-2xl border-4 transition-all duration-300"
        style={{
          left: rect.left - PAD,
          top: rect.top - PAD,
          width: rect.width + PAD * 2,
          height: rect.height + PAD * 2,
          // While the kid watches their change happen, the page is not dimmed.
          boxShadow: watching ? 'none' : '0 0 0 200vmax rgb(17 17 17 / 0.55)',
        }}
      />
      {step.doIt && (
        <Pointer
          aria-hidden
          className="text-ink absolute size-10 animate-bounce fill-[#ffd23f] drop-shadow-[2px_2px_0_#111]"
          style={{
            left: rect.left + rect.width / 2 - 8,
            top: Math.min(rect.top + rect.height / 2, window.innerHeight - 60),
          }}
          strokeWidth={2}
        />
      )}
      <motion.div
        key={index}
        role="status"
        initial={{ opacity: 0, y: below ? -8 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-line bg-surface-raised rounded-card shadow-brutal-lg pointer-events-auto absolute border-[3px] p-4"
        style={{ left, width, ...position }}
      >
        <p className="text-caption text-ink-muted font-display mb-1 font-semibold">
          {index + 1} of {steps.length}
        </p>
        <p className="font-display text-xl leading-snug font-semibold">{step.text}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onDone} className="-ml-2">
            Skip
          </Button>
          {step.doIt ? (
            <span className="text-caption text-ink-muted font-bold">
              {watching ? 'Nice! Watch what happens…' : 'Try it now!'}
            </span>
          ) : (
            <Button size="sm" onClick={next} autoFocus>
              {index === steps.length - 1 ? 'Let’s play!' : 'Got it'}
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  )
}
