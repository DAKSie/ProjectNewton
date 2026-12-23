import { useEffect, useRef, type RefObject } from 'react'

import {
  takeAction,
  useSimulationStore,
  type GraphPoint,
} from '@/features/simulations/engine/store'
import type {
  AnySimulationDefinition,
  ParameterValues,
  SimulationRenderer,
} from '@/features/simulations/engine/types'
import { useProgressStore } from '@/stores/progressStore'

/** Physics advances in fixed sub-steps for stability, independent of FPS. */
const PHYSICS_STEP = 1 / 240
/** Wall-clock frame delta cap: a background tab must not explode the sim. */
const MAX_FRAME_DELTA = 0.1
/** Simulation-time interval between graph samples / clock updates. */
const SAMPLE_INTERVAL = 0.05

/**
 * The engine's heartbeat. Owns the requestAnimationFrame loop and the
 * mutable physics state, and mediates between the three layers:
 *
 *   store (control state)  →  step() physics  →  renderer.draw()
 *
 * Physics state lives in a local variable, not in React or Zustand — the
 * loop reads control state via getState() each frame, so play/pause/speed/
 * parameter changes take effect immediately without re-rendering anything.
 */
export function useSimulationRunner(
  definition: AnySimulationDefinition,
  containerRef: RefObject<HTMLDivElement | null>,
) {
  const rendererRef = useRef<SimulationRenderer | null>(null)

  const resetToken = useSimulationStore((s) => s.resetToken)
  // Serialized params participate in the loop's deps only when the definition
  // asks for re-initialization on parameter change (all params, or a listed few).
  const paramsKey = useSimulationStore((s) => resetKey(definition, s.params))

  /* Renderer lifecycle: mount into the container, track its size. */
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const renderer = definition.createRenderer()
    renderer.mount(container)
    rendererRef.current = renderer

    const measure = () => {
      const rect = container.getBoundingClientRect()
      renderer.resize({
        width: rect.width,
        height: rect.height,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)

    return () => {
      observer.disconnect()
      renderer.unmount()
      rendererRef.current = null
    }
  }, [definition, containerRef])

  /* Physics + draw loop. Re-runs on reset (and param change when opted in). */
  useEffect(() => {
    const store = useSimulationStore.getState()
    // A fresh loop is a fresh run: zero the clock and graphs (covers the
    // param-relaunch case, where reset() was never called).
    store.beginRun()
    let state = definition.init(useSimulationStore.getState().params)
    let simTime = 0
    let lastSampleTime = -Infinity
    let finished = false
    let last = performance.now()
    let frame = 0

    const sample = () => {
      const samples: Record<string, GraphPoint> = {}
      for (const graph of definition.graphs ?? []) {
        for (const series of graph.series) {
          const point = series.sample(state, simTime)
          if (point) samples[`${graph.id}/${series.id}`] = point
        }
      }
      useSimulationStore.getState().pushSamples(simTime, samples)
      lastSampleTime = simTime
    }

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const { status, speed, params } = useSimulationStore.getState()
      const delta = Math.min((now - last) / 1000, MAX_FRAME_DELTA)
      last = now

      // Stage buttons ("Fire!", "Add a drop") act on the live state.
      for (let action; (action = takeAction(definition.actions)) !== undefined;) {
        if (!action) continue
        const store = useSimulationStore.getState()
        if (action.restart) {
          store.beginRun()
          simTime = 0
          state = action.run(definition.init(params), params)
          sample()
        } else {
          state = action.run(state, params)
          store.resumeRun()
        }
        finished = false
      }

      if (status === 'running' && !finished) {
        // Fixed-timestep integration: accumulate scaled wall time, consume it
        // in constant slices so physics accuracy is independent of frame rate
        // and playback speed.
        let remaining = delta * speed
        while (remaining > 0) {
          const h = Math.min(PHYSICS_STEP, remaining)
          state = definition.step(state, h, params)
          simTime += h
          remaining -= h
        }

        if (simTime - lastSampleTime >= SAMPLE_INTERVAL) sample()

        if (definition.isFinished?.(state)) {
          finished = true
          sample()
          useSimulationStore.getState().finishRun()
        }
      }

      rendererRef.current?.draw(state, params, simTime)

      // Missions are checked every frame (paused too: some are about params),
      // only until they are done — a few closure calls per frame.
      if (definition.missions) {
        const progress = useProgressStore.getState()
        const done = progress.missions[definition.id]
        const ctx = { selected: rendererRef.current?.selection?.() ?? null, time: simTime }
        for (const mission of definition.missions) {
          if (!done?.includes(mission.id) && mission.check(state, params, ctx)) {
            progress.recordMission(definition.id, mission.id)
          }
        }
      }
    }

    // Seed t = 0 into the graphs so curves start at the origin.
    sample()
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
    // resetToken/paramsKey are not read in the body; they intentionally
    // retrigger this effect to re-initialize the physics state.
  }, [definition, resetToken, paramsKey])
}

function resetKey(definition: AnySimulationDefinition, params: ParameterValues): string {
  const reset = definition.resetOnParamChange
  if (!reset) return ''
  const ids = reset === true ? Object.keys(params) : reset
  return ids.map((id) => String(params[id])).join('|')
}
