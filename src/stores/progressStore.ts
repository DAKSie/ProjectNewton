import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/*
 * Learning progress, persisted locally: which levels (simulations) a student
 * has opened, which missions they completed (1 mission = 1 star), and their
 * best quiz score (an aced quiz = a trophy). Keyed by simulation id.
 */

export interface QuizResult {
  score: number
  total: number
}

interface ProgressState {
  visited: Record<string, true>
  quizBest: Record<string, QuizResult>
  missions: Record<string, string[]>
  /** Activities whose introduction was finished or skipped (never auto-shown again). */
  introSeen: Record<string, true>
  markVisited: (simulationId: string) => void
  markIntroSeen: (simulationId: string) => void
  recordQuiz: (simulationId: string, score: number, total: number) => void
  recordMission: (simulationId: string, missionId: string) => void
  resetProgress: () => void
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      visited: {},
      quizBest: {},
      missions: {},
      introSeen: {},
      markVisited: (id) =>
        set((s) => (s.visited[id] ? s : { visited: { ...s.visited, [id]: true } })),
      recordQuiz: (id, score, total) =>
        set((s) => {
          const prev = s.quizBest[id]
          if (prev && prev.score / prev.total >= score / total) return s
          return { quizBest: { ...s.quizBest, [id]: { score, total } } }
        }),
      recordMission: (id, missionId) =>
        set((s) => {
          const done = s.missions[id] ?? []
          if (done.includes(missionId)) return s
          return { missions: { ...s.missions, [id]: [...done, missionId] } }
        }),
      markIntroSeen: (id) =>
        set((s) => (s.introSeen[id] ? s : { introSeen: { ...s.introSeen, [id]: true } })),
      resetProgress: () => set({ visited: {}, quizBest: {}, missions: {}, introSeen: {} }),
    }),
    // v1 added missions; older saved progress merges in with missions = {}.
    {
      name: 'scilab-progress',
      version: 1,
      // Keys added later (introSeen) are filled in by persist's default merge.
      migrate: (old) => ({ missions: {}, ...(old as object) }) as ProgressState,
    },
  ),
)

/** A quiz counts as aced (a trophy) once every answer was right. */
export function isMastered(result: QuizResult | undefined): boolean {
  return Boolean(result && result.score === result.total)
}

/** Stars earned in one level: one per completed mission, max 3. */
export function starsFor(missions: Record<string, string[]>, simulationId: string): number {
  return Math.min(3, missions[simulationId]?.length ?? 0)
}
