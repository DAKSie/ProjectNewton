import { useCallback, useEffect, useRef, useState } from 'react'

import { SimulationToolbar } from '@/features/simulations/engine/components/SimulationToolbar'
import type { AnySimulationDefinition } from '@/features/simulations/engine/types'
import { useSimulationRunner } from '@/features/simulations/engine/useSimulationRunner'

interface SimulationCanvasProps {
  definition: AnySimulationDefinition
}

/**
 * The stage: toolbar + renderer mount point, and the fullscreen target.
 * The renderer (Canvas 2D, Three.js, …) attaches its own element into the
 * inner container; this component never touches what's drawn.
 */
export function SimulationCanvas({ definition }: SimulationCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)

  useSimulationRunner(definition, mountRef)

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      void stageRef.current?.requestFullscreen()
    }
  }, [])

  return (
    <div ref={stageRef} className="bg-surface flex h-full min-h-[28rem] flex-col">
      <SimulationToolbar fullscreen={fullscreen} onToggleFullscreen={toggleFullscreen} />
      <div ref={mountRef} className="relative min-h-0 flex-1" />
    </div>
  )
}
