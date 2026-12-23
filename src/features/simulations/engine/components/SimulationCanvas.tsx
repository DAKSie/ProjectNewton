import { useCallback, useEffect, useRef, useState } from 'react'

import { SimulationToolbar } from '@/features/simulations/engine/components/SimulationToolbar'
import { actionQueue } from '@/features/simulations/engine/store'
import type { AnySimulationDefinition } from '@/features/simulations/engine/types'
import { useSimulationRunner } from '@/features/simulations/engine/useSimulationRunner'
import { cn } from '@/lib/utils'

interface SimulationCanvasProps {
  definition: AnySimulationDefinition
}

/**
 * The stage: toolbar + renderer mount point + the big action buttons, and the
 * fullscreen target. The renderer (Canvas 2D, Three.js, SVG) attaches its own
 * element inside the mount; this component never touches what's drawn.
 */
export function SimulationCanvas({ definition }: SimulationCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  // iPhone Safari has no element fullscreen: fall back to a fixed overlay.
  const [pseudo, setPseudo] = useState(false)

  useSimulationRunner(definition, mountRef)

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    if (!pseudo) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPseudo(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pseudo])

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenEnabled) setPseudo((v) => !v)
    else if (document.fullscreenElement) void document.exitFullscreen()
    else void stageRef.current?.requestFullscreen()
  }, [])

  return (
    <div
      ref={stageRef}
      className={cn('bg-surface flex flex-col', pseudo && 'fixed inset-0 z-[80]')}
    >
      <SimulationToolbar fullscreen={fullscreen || pseudo} onToggleFullscreen={toggleFullscreen} />
      {/* Height fits an iPhone SE screen with the mission card still in view. */}
      <div
        ref={mountRef}
        data-intro="stage"
        className={cn(
          'relative',
          fullscreen || pseudo
            ? 'min-h-0 flex-1'
            : 'h-[clamp(240px,42svh,520px)] lg:h-[min(62vh,620px)]',
        )}
      />
      {definition.actions && definition.actions.length > 0 && (
        <div
          data-intro="actions"
          className="border-line bg-surface-raised flex gap-2 border-t-2 p-2"
        >
          {definition.actions.map((action) => (
            <button
              key={action.id}
              type="button"
              data-intro={`action:${action.id}`}
              // The runner applies it next frame and resumes play if paused.
              onClick={() => actionQueue.push(action.id)}
              className="focus-ring border-line bg-highlight text-on-color rounded-field shadow-brutal-sm pressable font-display flex h-14 min-w-0 flex-1 items-center justify-center gap-2 border-2 px-2 text-lg font-semibold"
              style={action.color ? { background: action.color } : undefined}
            >
              {action.icon && <action.icon className="size-5 shrink-0" strokeWidth={2.5} />}
              <span className="truncate">{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
