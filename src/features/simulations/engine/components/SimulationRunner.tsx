import { NotebookPen } from 'lucide-react'

import { ExplanationPanel, FormulaCard, GraphCard, QuizPanel } from '@/components/lab'
import { Badge } from '@/components/ui'
import { SimulationCanvas } from '@/features/simulations/engine/components/SimulationCanvas'
import { SimulationControls } from '@/features/simulations/engine/components/SimulationControls'
import { SimulationLayout } from '@/features/simulations/components/SimulationLayout'
import { difficultyBadgeVariant, difficultyLabel } from '@/features/simulations/engine/difficulty'
import { useSimulationStore } from '@/features/simulations/engine/store'
import type { AnySimulationDefinition, GraphSpec } from '@/features/simulations/engine/types'
import type { Subject } from '@/features/subjects/types'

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
 * Assembles a complete simulation page from a definition. Every simulation
 * automatically receives: title, description, difficulty badge, toolbar,
 * canvas, generated control panel, live graphs, formula card, explanation,
 * teacher notes (in teacher mode), and quiz — each only if defined.
 *
 * The engine store must already be configured for this definition when this
 * mounts (SimulationPage does so as part of loading the definition).
 */
export function SimulationRunner({ definition, subject }: SimulationRunnerProps) {
  const teacherMode = useSimulationStore((s) => s.teacherMode)
  const resetParams = useSimulationStore((s) => s.resetParams)

  return (
    <SimulationLayout
      subject={subject}
      title={definition.title}
      description={definition.description ?? definition.summary}
      meta={
        <Badge variant={difficultyBadgeVariant[definition.difficulty]}>
          {difficultyLabel[definition.difficulty]}
        </Badge>
      }
      controls={<SimulationControls definition={definition} />}
      onResetControls={resetParams}
      aside={
        <div className="grid gap-6 lg:grid-cols-2">
          {definition.graphs?.map((spec) => (
            <EngineGraph key={spec.id} spec={spec} />
          ))}
          {definition.formula && <FormulaCard {...definition.formula} />}
          {definition.explanation && <ExplanationPanel>{definition.explanation}</ExplanationPanel>}
          {teacherMode && definition.teacherNotes && (
            <ExplanationPanel title="Teacher notes" icon={NotebookPen}>
              {definition.teacherNotes}
            </ExplanationPanel>
          )}
          {definition.quiz && definition.quiz.length > 0 && (
            <QuizPanel questions={definition.quiz} revealAnswers={teacherMode} />
          )}
        </div>
      }
    >
      <SimulationCanvas definition={definition} />
    </SimulationLayout>
  )
}
