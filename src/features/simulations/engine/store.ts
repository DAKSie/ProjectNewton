import { create } from 'zustand'

import type { ParameterValue, ParameterValues } from '@/features/simulations/engine/types'

/*
 * Simulation State — the single Zustand store behind every simulation page.
 *
 * Split of responsibilities:
 *   - This store holds CONTROL state (running/paused, speed, parameters,
 *     teacher mode) and PRESENTATION state (throttled clock, graph samples).
 *   - The high-frequency PHYSICS state lives in a ref inside the runner loop
 *     and never touches the store — pushing 60–240 updates/sec through React
 *     subscribers would be wasted work. The store receives samples at a low,
 *     fixed rate instead.
 */

export type SimulationStatus = 'running' | 'paused'

export const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4] as const

/**
 * Action ids pressed on the stage ("Fire!"), drained by the runner each frame.
 * A plain array, not store state: pressing a button must not re-render anything.
 */
export const actionQueue: string[] = []

/**
 * Take the next pressed action off the queue: undefined when the queue is
 * empty, null when the id matches none of this simulation's actions.
 */
export function takeAction<A extends { id: string }>(
  actions: A[] | undefined,
): A | null | undefined {
  if (actionQueue.length === 0) return undefined
  const id = actionQueue.shift()
  return actions?.find((a) => a.id === id) ?? null
}

/** Hard cap per series so long-running simulations can't grow unbounded. */
const MAX_GRAPH_POINTS = 1200

export interface GraphPoint {
  x: number
  y: number
}

interface SimulationEngineState {
  status: SimulationStatus
  /** Simulation clock in seconds (throttled — for display, not physics). */
  time: number
  speed: number
  params: ParameterValues
  defaults: ParameterValues
  teacherMode: boolean
  /** Set by the runner when the definition reports its run is complete. */
  finished: boolean
  /** Sampled series data, keyed "graphId/seriesId". */
  graphData: Record<string, GraphPoint[]>
  /** Incremented on every reset; the runner watches it to re-init physics. */
  resetToken: number

  /** Called once when a simulation mounts. Wipes all previous run state. */
  configure: (defaults: ParameterValues) => void
  play: () => void
  pause: () => void
  /** Pause ↔ resume; pressing play on a finished run restarts it instead. */
  togglePlay: () => void
  setSpeed: (speed: number) => void
  setParam: (id: string, value: ParameterValue) => void
  /** Restart the current run (same parameters, t = 0). */
  reset: () => void
  /** Restore default parameters and restart. */
  resetParams: () => void
  toggleTeacherMode: () => void
  /** Called by the runner when a new run begins (mount, reset, param relaunch). */
  beginRun: () => void
  /** Called by the runner when isFinished() reports completion. */
  finishRun: () => void
  /** Continue a finished/paused run in place (an action changed the state). */
  resumeRun: () => void
  /** Batched by the runner at sample rate. */
  pushSamples: (time: number, samples: Record<string, GraphPoint>) => void
}

export const useSimulationStore = create<SimulationEngineState>()((set) => ({
  status: 'running',
  time: 0,
  speed: 1,
  params: {},
  defaults: {},
  teacherMode: false,
  finished: false,
  graphData: {},
  resetToken: 0,

  configure: (defaults) => {
    actionQueue.length = 0
    set({
      status: 'running',
      time: 0,
      speed: 1,
      params: defaults,
      defaults,
      finished: false,
      graphData: {},
      resetToken: 0,
    })
  },

  play: () => set({ status: 'running' }),
  pause: () => set({ status: 'paused' }),
  togglePlay: () =>
    set((s) =>
      s.finished
        ? {
            time: 0,
            graphData: {},
            status: 'running',
            finished: false,
            resetToken: s.resetToken + 1,
          }
        : { status: s.status === 'running' ? 'paused' : 'running' },
    ),

  setSpeed: (speed) => set({ speed }),

  setParam: (id, value) => set((s) => ({ params: { ...s.params, [id]: value } })),

  reset: () =>
    set((s) => ({
      time: 0,
      graphData: {},
      status: 'running',
      finished: false,
      resetToken: s.resetToken + 1,
    })),

  resetParams: () =>
    set((s) => ({
      params: s.defaults,
      time: 0,
      graphData: {},
      status: 'running',
      finished: false,
      resetToken: s.resetToken + 1,
    })),

  toggleTeacherMode: () => set((s) => ({ teacherMode: !s.teacherMode })),

  beginRun: () => set({ time: 0, graphData: {}, status: 'running', finished: false }),

  finishRun: () => set({ status: 'paused', finished: true }),

  resumeRun: () => set({ status: 'running', finished: false }),

  pushSamples: (time, samples) =>
    set((s) => {
      // No graphs: just tick the clock (keeps the toolbar time moving).
      if (Object.keys(samples).length === 0) return { time }
      const graphData = { ...s.graphData }
      for (const [key, point] of Object.entries(samples)) {
        const series = graphData[key] ?? []
        graphData[key] =
          series.length >= MAX_GRAPH_POINTS ? [...series.slice(1), point] : [...series, point]
      }
      return { graphData, time }
    }),
}))
