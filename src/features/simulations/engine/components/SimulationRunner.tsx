import { Lightbulb, LineChart, NotebookPen, SlidersHorizontal, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { ControlPanel, ExplanationPanel, FormulaCard, GraphCard, QuizPanel } from '@/components/lab'
import { Checkbox, Tabs, type TabItem } from '@/components/ui'
import { Coach, IntroCard } from '@/features/simulations/components/Intro'
import { MissionCard } from '@/features/simulations/components/MissionCard'
import { SimulationLayout } from '@/features/simulations/components/SimulationLayout'
import { SimulationCanvas } from '@/features/simulations/engine/components/SimulationCanvas'
import { SimulationControls } from '@/features/simulations/engine/components/SimulationControls'
import { useSimulationStore } from '@/features/simulations/engine/store'
import type {
  AnySimulationDefinition,
  GraphSpec,
  IntroStep,
} from '@/features/simulations/engine/types'
import { getSimulationsBySubject } from '@/features/simulations/registry'
import type { Subject } from '@/features/subjects/types'
import { starsFor, useProgressStore } from '@/stores/progressStore'

/** Bridges one GraphSpec to the design system's GraphCard with live samples. */
function EngineGraph({ spec }: { spec: GraphSpec }) {
  const graphData = useSimulationStore((s) => s.graphData)

  return (
    <GraphCard
      title={spec.title}
      {...(spec.description ? { description: spec.description } : {})}
      {...(spec.xLabel ? { xLabel: spec.xLabel } : {})}
      {...(spec.yLabel ? { yLabel: spec.yLabel } : {})}
      series={spec.series.map((series) => ({
        id: series.id,
        label: series.label,
        ...(series.color ? { color: series.color } : {}),
        points: graphData[`${spec.id}/${series.id}`] ?? [],
      }))}
    />
  )
}

interface SimulationRunnerProps {
  definition: AnySimulationDefinition
  subject: Subject
}

/**
 * Assembles a level from a definition: stage, mission card, and the
 * Controls / Graphs / Learn / Quiz tabs — each tab only if the definition
 * provides its content. The engine store must already be configured.
 */
export function SimulationRunner({ definition, subject }: SimulationRunnerProps) {
  const teacherMode = useSimulationStore((s) => s.teacherMode)
  const toggleTeacherMode = useSimulationStore((s) => s.toggleTeacherMode)
  const resetParams = useSimulationStore((s) => s.resetParams)
  const recordQuiz = useProgressStore((s) => s.recordQuiz)
  const stars = useProgressStore((s) => starsFor(s.missions, definition.id))
  const [tab, setTab] = useState('controls')
  const [intro, setIntro] = useState<'card' | 'coach' | null>(null)

  // First visit only: the activity introduces itself (after the stage settles).
  useEffect(() => {
    if (!definition.intro || useProgressStore.getState().introSeen[definition.id]) return
    const timer = window.setTimeout(() => setIntro('card'), 450)
    return () => window.clearTimeout(timer)
  }, [definition])
  const finishIntro = useCallback(() => {
    setIntro(null)
    useProgressStore.getState().markIntroSeen(definition.id)
  }, [definition.id])
  // Controls must be on screen for a coach step that points at one.
  const showTarget = useCallback((step: IntroStep) => {
    if (step.target.startsWith('param:')) setTab('controls')
  }, [])
  // The activity's own steps, then its current mission — fixed when the coach opens.
  const [coachSteps, setCoachSteps] = useState<IntroStep[]>([])
  const startCoach = () => {
    const done = useProgressStore.getState().missions[definition.id] ?? []
    const mission = definition.missions?.find((m) => !done.includes(m.id))
    setCoachSteps([
      ...(definition.intro?.steps ?? []),
      ...(mission ? [{ target: 'mission', text: `Your mission: ${mission.title}` }] : []),
    ])
    setIntro('coach')
  }

  useEffect(() => {
    useProgressStore.getState().markVisited(definition.id)
  }, [definition.id])

  // Keyboard transport: Space = play/pause, R = restart. Skipped while typing
  // or when a control has focus (Space would also activate it).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, button, a, [contenteditable="true"]')) return
      const store = useSimulationStore.getState()
      if (e.key === ' ') {
        e.preventDefault()
        store.togglePlay()
      } else if (e.key === 'r' || e.key === 'R') {
        store.reset()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const levels = getSimulationsBySubject(subject.id)
  const index = levels.findIndex((l) => l.id === definition.id)
  const nextLevel = levels[index + 1]
  const next = nextLevel
    ? { to: `/subjects/${subject.id}/simulations/${nextLevel.id}`, label: 'Next level' }
    : { to: `/subjects/${subject.id}`, label: 'Back to the map' }

  const hasQuiz = Boolean(definition.quiz && definition.quiz.length > 0)
  const openQuiz = () => {
    setTab('quiz')
    document.getElementById('level-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const tabs: TabItem[] = [
    {
      id: 'controls',
      label: 'Controls',
      icon: SlidersHorizontal,
      content: (
        <ControlPanel title="Try changing one thing" onReset={resetParams}>
          <SimulationControls definition={definition} />
        </ControlPanel>
      ),
    },
  ]
  if (definition.graphs?.length) {
    tabs.push({
      id: 'graphs',
      label: 'Graphs',
      icon: LineChart,
      content: (
        <div className="grid gap-4">
          {definition.graphs.map((spec) => (
            <EngineGraph key={spec.id} spec={spec} />
          ))}
        </div>
      ),
    })
  }
  tabs.push({
    id: 'learn',
    label: 'Learn',
    icon: Lightbulb,
    content: (
      <div className="grid gap-4">
        {definition.explanation && (
          <ExplanationPanel stepped>{definition.explanation}</ExplanationPanel>
        )}
        {definition.formula && <FormulaCard {...definition.formula} />}
        {/* Teacher tools: deliberately last, out of the kids' main path. */}
        <Checkbox
          label="Teacher mode"
          description="Shows answer keys and teaching notes"
          checked={teacherMode}
          onChange={toggleTeacherMode}
        />
        {teacherMode && definition.teacherNotes && (
          <ExplanationPanel title="Teacher notes" icon={NotebookPen}>
            {definition.teacherNotes}
          </ExplanationPanel>
        )}
      </div>
    ),
  })
  if (hasQuiz) {
    tabs.push({
      id: 'quiz',
      label: 'Quiz',
      icon: Trophy,
      content: (
        <QuizPanel
          questions={definition.quiz!}
          revealAnswers={teacherMode}
          onComplete={(score, total) => recordQuiz(definition.id, score, total)}
        />
      ),
    })
  }

  return (
    <>
      <SimulationLayout
        subject={subject}
        title={definition.title}
        level={index + 1}
        stars={stars}
        summary={definition.summary}
        {...(definition.intro ? { onHelp: () => setIntro('card') } : {})}
        overlay={
          intro === 'card' && definition.intro ? (
            <IntroCard
              intro={definition.intro}
              title={definition.title}
              onStart={startCoach}
              onSkip={finishIntro}
            />
          ) : null
        }
        mission={
          <MissionCard
            definition={definition}
            next={next}
            {...(hasQuiz ? { onQuiz: openQuiz } : {})}
          />
        }
        tabs={<Tabs items={tabs} value={tab} onChange={setTab} />}
      >
        <SimulationCanvas definition={definition} />
      </SimulationLayout>
      {intro === 'coach' && <Coach steps={coachSteps} onStep={showTarget} onDone={finishIntro} />}
    </>
  )
}
