import { AnimatePresence, motion } from 'framer-motion'
import { Check, GraduationCap, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'

import { Badge, Button, Card, Icon } from '@/components/ui'
import { easeFluid } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface QuizQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  /** Shown after answering, right or wrong. */
  explanation?: string
}

interface QuizPanelProps {
  title?: string
  questions: QuizQuestion[]
  /** Teacher mode: highlights the correct option before answering. */
  revealAnswers?: boolean
  className?: string
}

/**
 * Self-contained check-your-understanding quiz: immediate feedback per
 * question, running score, and a results screen. Simulations pass their own
 * question sets; all interaction state lives inside.
 */
export function QuizPanel({
  title = 'Check your understanding',
  questions,
  revealAnswers = false,
  className,
}: QuizPanelProps) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const question = questions[index]
  const answered = selected !== null

  const choose = (optionIndex: number) => {
    if (answered || !question) return
    setSelected(optionIndex)
    if (optionIndex === question.correctIndex) setScore((s) => s + 1)
  }

  const next = () => {
    if (index + 1 >= questions.length) {
      setFinished(true)
    } else {
      setIndex((i) => i + 1)
      setSelected(null)
    }
  }

  const restart = () => {
    setIndex(0)
    setSelected(null)
    setScore(0)
    setFinished(false)
  }

  if (questions.length === 0 || !question) return null

  return (
    <Card className={className}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-accent-soft text-accent flex size-8 items-center justify-center rounded-full">
            <Icon icon={GraduationCap} />
          </span>
          <h2 className="text-body font-semibold">{title}</h2>
        </div>
        {!finished && (
          <Badge variant="accent">
            {index + 1} / {questions.length}
          </Badge>
        )}
      </div>

      <AnimatePresence mode="wait">
        {finished ? (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: easeFluid }}
            className="flex flex-col items-center gap-4 py-6 text-center"
          >
            <p className="text-display">
              {score}
              <span className="text-ink-faint text-headline">/{questions.length}</span>
            </p>
            <p className="text-caption text-ink-muted max-w-xs">
              {score === questions.length
                ? 'Perfect score — you clearly ran the experiment carefully.'
                : score >= questions.length / 2
                  ? 'Solid work. Revisit the simulation to close the gaps.'
                  : 'Worth another pass — play with the simulation and retry.'}
            </p>
            <Button variant="secondary" size="sm" icon={RotateCcw} onClick={restart}>
              Try again
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: easeFluid }}
          >
            <p className="text-body mb-4 font-medium">{question.prompt}</p>

            <div className="flex flex-col gap-2">
              {question.options.map((option, i) => {
                const isCorrect = i === question.correctIndex
                const isSelected = i === selected
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => choose(i)}
                    disabled={answered}
                    className={cn(
                      'focus-ring rounded-field text-caption flex items-center justify-between gap-3 border px-4 py-3 text-left font-medium transition-all duration-200',
                      !answered &&
                        (revealAnswers && isCorrect
                          ? 'border-success/60 bg-success-soft/50 cursor-pointer'
                          : 'border-line hover:border-ink-faint hover:bg-accent-soft/50 cursor-pointer'),
                      answered && isCorrect && 'border-success bg-success-soft text-success',
                      answered &&
                        isSelected &&
                        !isCorrect &&
                        'border-danger bg-danger-soft text-danger',
                      answered && !isSelected && !isCorrect && 'border-line opacity-50',
                    )}
                  >
                    {option}
                    {(answered || revealAnswers) && isCorrect && <Icon icon={Check} />}
                    {answered && isSelected && !isCorrect && <Icon icon={X} />}
                  </button>
                )
              })}
            </div>

            <AnimatePresence>
              {answered && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25, ease: easeFluid }}
                  className="overflow-hidden"
                >
                  {question.explanation && (
                    <p className="text-caption text-ink-muted bg-accent-soft/50 rounded-field mt-4 px-4 py-3 leading-relaxed">
                      {question.explanation}
                    </p>
                  )}
                  <div className="mt-4 flex justify-end">
                    <Button size="sm" onClick={next}>
                      {index + 1 >= questions.length ? 'See results' : 'Next question'}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
