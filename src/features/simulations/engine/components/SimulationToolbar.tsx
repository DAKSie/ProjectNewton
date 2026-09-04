import {
  ChevronDown,
  GraduationCap,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'

import { Button, Dropdown, Icon, Tooltip } from '@/components/ui'
import { SPEED_OPTIONS, useSimulationStore } from '@/features/simulations/engine/store'
import { cn } from '@/lib/utils'

function formatSpeed(speed: number): string {
  return `${speed}×`
}

interface SimulationToolbarProps {
  fullscreen: boolean
  onToggleFullscreen: () => void
}

/**
 * Transport bar shared by every simulation: play/pause, reset, clock,
 * playback speed, teacher mode, and fullscreen. Talks only to the engine
 * store — it has no idea which simulation is running.
 */
export function SimulationToolbar({ fullscreen, onToggleFullscreen }: SimulationToolbarProps) {
  const status = useSimulationStore((s) => s.status)
  const time = useSimulationStore((s) => s.time)
  const speed = useSimulationStore((s) => s.speed)
  const teacherMode = useSimulationStore((s) => s.teacherMode)
  const togglePlay = useSimulationStore((s) => s.togglePlay)
  const reset = useSimulationStore((s) => s.reset)
  const setSpeed = useSimulationStore((s) => s.setSpeed)
  const toggleTeacherMode = useSimulationStore((s) => s.toggleTeacherMode)

  const running = status === 'running'

  return (
    <div className="border-line/60 flex items-center justify-between gap-2 border-b px-3 py-2">
      <div className="flex items-center gap-1">
        <Tooltip content={running ? 'Pause' : 'Resume'}>
          <Button
            size="icon"
            variant="ghost"
            onClick={togglePlay}
            aria-label={running ? 'Pause simulation' : 'Resume simulation'}
          >
            <Icon icon={running ? Pause : Play} size="md" />
          </Button>
        </Tooltip>
        <Tooltip content="Restart run">
          <Button size="icon" variant="ghost" onClick={reset} aria-label="Restart simulation">
            <Icon icon={RotateCcw} />
          </Button>
        </Tooltip>
        <span
          className="text-caption text-ink-muted ml-1 font-mono tabular-nums"
          aria-label="Simulation clock"
        >
          t = {time.toFixed(2)} s
        </span>
      </div>

      <div className="flex items-center gap-1">
        <Dropdown
          align="right"
          trigger={() => (
            <span className="text-caption text-ink-muted hover:text-ink inline-flex h-10 items-center gap-1 rounded-full px-3 font-mono font-medium transition-colors">
              {formatSpeed(speed)}
              <Icon icon={ChevronDown} size="xs" />
            </span>
          )}
          items={SPEED_OPTIONS.map((option) => ({
            id: String(option),
            label: `${formatSpeed(option)} ${option === 1 ? '(normal)' : ''}`.trim(),
            onSelect: () => setSpeed(option),
          }))}
        />
        <Tooltip
          content={teacherMode ? 'Disable teacher mode' : 'Teacher mode: notes & answer keys'}
        >
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleTeacherMode}
            aria-pressed={teacherMode}
            aria-label="Toggle teacher mode"
            className={cn(teacherMode && 'bg-accent-soft text-accent')}
          >
            <Icon icon={GraduationCap} size="md" />
          </Button>
        </Tooltip>
        <Tooltip content={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
          <Button
            size="icon"
            variant="ghost"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            <Icon icon={fullscreen ? Minimize : Maximize} />
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
