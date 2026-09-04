import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'

import { PageLoader } from '@/components/ui'
import { SimulationRunner } from '@/features/simulations/engine/components/SimulationRunner'
import { useSimulationStore } from '@/features/simulations/engine/store'
import {
  defaultParameters,
  type AnySimulationDefinition,
} from '@/features/simulations/engine/types'
import { getSimulation, type SimulationEntry } from '@/features/simulations/registry'
import { getSubject } from '@/features/subjects/data/subjects'
import type { Subject } from '@/features/subjects/types'

interface LoadedSimulation {
  entryId: string
  definition: AnySimulationDefinition
}

function SimulationLoader({ entry, subject }: { entry: SimulationEntry; subject: Subject }) {
  const [loaded, setLoaded] = useState<LoadedSimulation | null>(null)

  useEffect(() => {
    let cancelled = false
    void entry.load().then((module) => {
      if (cancelled) return
      // Configure the engine store BEFORE the runner mounts, so the physics
      // loop's first init() already sees this simulation's default parameters.
      useSimulationStore.getState().configure(defaultParameters(module.default))
      setLoaded({ entryId: entry.id, definition: module.default })
    })
    return () => {
      cancelled = true
    }
  }, [entry])

  if (loaded?.entryId !== entry.id) return <PageLoader />
  return <SimulationRunner key={loaded.entryId} definition={loaded.definition} subject={subject} />
}

/**
 * Host route for every simulation: resolves the registry entry from the URL,
 * lazy-loads its definition (which may pull heavy renderer deps like
 * three.js), configures the engine store, and hands off to the engine.
 * Individual simulations never deal with routing.
 */
export default function SimulationPage() {
  const { subjectId, simulationId } = useParams()
  const subject = getSubject(subjectId)
  const entry = getSimulation(subjectId, simulationId)

  if (!subject || !entry) return <Navigate to="/404" replace />

  return <SimulationLoader entry={entry} subject={subject} />
}
