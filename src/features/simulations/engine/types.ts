import type { ReactNode } from 'react'

import type { QuizQuestion } from '@/components/lab'
import type { SubjectId } from '@/features/subjects/types'

/*
 * ============================================================================
 * The Simulation Interface — the single contract every simulation implements.
 *
 * A simulation is three separable things:
 *   1. Pure physics logic  — init() and step(), no DOM, no rendering.
 *   2. A renderer          — draws state into a container (Canvas 2D, Three.js,
 *                            SVG… anything satisfying SimulationRenderer).
 *   3. Declarative content — parameters, formula, explanation, quiz, graphs.
 *
 * The engine (store + runner + components) supplies everything else: the
 * play/pause/reset/speed toolbar, auto-generated parameter controls, live
 * graphs, fullscreen, teacher mode, and page layout. Authors write physics
 * and a draw function; the rest is configuration.
 * ============================================================================
 */

export type ParameterValue = number | boolean | string
export type ParameterValues = Record<string, ParameterValue>

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

/* ---- Parameter schema (drives the auto-generated Control Panel) ---------- */

interface BaseParameter<P> {
  /** Must be a key of the simulation's parameter type. */
  id: keyof P & string
  label: string
}

export interface SliderParameter<P> extends BaseParameter<P> {
  kind: 'slider'
  min: number
  max: number
  step?: number
  unit?: string
  defaultValue: number
}

export interface ToggleParameter<P> extends BaseParameter<P> {
  kind: 'toggle'
  description?: string
  defaultValue: boolean
}

export interface SelectParameter<P> extends BaseParameter<P> {
  kind: 'select'
  options: Array<{ value: string; label: string; description?: string }>
  defaultValue: string
}

export type ParameterSchema<P = ParameterValues> =
  SliderParameter<P> | ToggleParameter<P> | SelectParameter<P>

/* ---- Rendering (kept strictly separate from physics) ---------------------- */

export interface ViewSize {
  width: number
  height: number
  dpr: number
}

/**
 * What the engine needs from any renderer. Implementations exist for
 * Canvas 2D (createCanvas2DRenderer) and Three.js (createThreeRenderer);
 * anything else can satisfy this interface directly.
 */
export interface SimulationRenderer<S = unknown, P extends ParameterValues = ParameterValues> {
  mount: (container: HTMLElement) => void
  resize: (size: ViewSize) => void
  /** Called every animation frame with the latest physics state. */
  draw: (state: S, params: P, time: number) => void
  unmount: () => void
}

export type RendererFactory<
  S = unknown,
  P extends ParameterValues = ParameterValues,
> = () => SimulationRenderer<S, P>

/* ---- Graphs (sampled automatically by the engine while running) ----------- */

export interface GraphSeriesSpec<S = unknown> {
  id: string
  label: string
  /** CSS color; defaults to the theme accent. */
  color?: string
  /** Return the next point for the current state, or null to skip sampling. */
  sample: (state: S, time: number) => { x: number; y: number } | null
}

export interface GraphSpec<S = unknown> {
  id: string
  title: string
  description?: string
  xLabel?: string
  yLabel?: string
  series: Array<GraphSeriesSpec<S>>
}

/* ---- Declarative companion content ---------------------------------------- */

export interface FormulaSpec {
  name: string
  formula: ReactNode
  description?: string
  variables?: Array<{ symbol: ReactNode; name: string; unit?: string }>
}

/* ---- The definition itself ------------------------------------------------ */

export interface SimulationDefinition<S = unknown, P extends ParameterValues = ParameterValues> {
  /* Identity & metadata (shown in cards, sidebar, page header) */
  id: string
  subjectId: SubjectId
  title: string
  summary: string
  description?: string
  difficulty: Difficulty

  /* Parameters → auto-generated sliders/toggles/selects */
  parameters: Array<ParameterSchema<P>>
  /**
   * When true, any parameter change re-initializes the physics state (e.g. a
   * projectile must relaunch). When false, parameters apply live mid-run
   * (e.g. changing gravity on a pendulum).
   */
  resetOnParamChange?: boolean

  /* Physics logic — pure functions, trivially unit-testable */
  init: (params: P) => S
  step: (state: S, dt: number, params: P) => S
  /** When provided, the engine auto-pauses once this returns true. */
  isFinished?: (state: S) => boolean

  /* Rendering */
  createRenderer: RendererFactory<S, P>

  /* Companion content, all optional — panels appear only when provided */
  formula?: FormulaSpec
  explanation?: ReactNode
  quiz?: QuizQuestion[]
  graphs?: Array<GraphSpec<S>>
  /** Shown only when Teacher Mode is enabled. */
  teacherNotes?: ReactNode
}

/**
 * Type-erased alias used by the registry and engine internals, which handle
 * definitions of heterogeneous state/parameter types.
 */
export type AnySimulationDefinition = SimulationDefinition

/**
 * Preserves full type inference for the author (state + parameter types flow
 * through init/step/draw/graphs) while erasing generics for the registry.
 */
export function defineSimulation<S, P extends ParameterValues>(
  definition: SimulationDefinition<S, P>,
): AnySimulationDefinition {
  return definition as unknown as AnySimulationDefinition
}

/** Builds the initial parameter record from a definition's schema. */
export function defaultParameters(definition: AnySimulationDefinition): ParameterValues {
  return Object.fromEntries(definition.parameters.map((p) => [p.id, p.defaultValue]))
}
