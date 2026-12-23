import { ChevronDown, Maximize, Minimize, Pause, Play, RotateCcw } from 'lucide-react'

import { Button, Dropdown, Icon, Tooltip } from '@/components/ui'
import { SPEED_OPTIONS, useSimulationStore } from '@/features/simulations/engine/store'

const speedLabel: Record<number, string> = {
  0.25: 'Super slow',
  0.5: 'Slow',
  1: 'Normal',
  2: 'Fast',
  4: 'Super fast',
}

interface SimulationToolbarProps {
  fullscreen: boolean
  onToggleFullscreen: () => void
}

/**
 * Transport bar shared by every simulation: play/pause, restart, clock,
 * playback speed, and fullscreen. Sized to fit a 375px-wide phone. Teacher
 * tools live in the Learn tab, out of the kids' path.
 */
export function SimulationToolbar({ fullscreen, onToggleFullscreen }: SimulationToolbarProps) {
  const status = useSimulationStore((s) => s.status)
  const time = useSimulationStore((s) => s.time)
  const speed = useSimulationStore((s) => s.speed)
  const togglePlay = useSimulationStore((s) => s.togglePlay)
  const reset = useSimulationStore((s) => s.reset)
  const setSpeed = useSimulationStore((s) => s.setSpeed)

  const running = status === 'running'

  return (
    <div
      data-toolbar
      className="border-line bg-surface-raised flex items-center justify-between gap-2 border-b-2 p-2"
    >
      <div className="flex items-center gap-2">
        <Tooltip content={running ? 'Pause (Space)' : 'Play (Space)'}>
          <Button
            size="icon"
            variant="primary"
            onClick={togglePlay}
            aria-label={running ? 'Pause' : 'Play'}
          >
            <Icon icon={running ? Pause : Play} size="md" />
          </Button>
        </Tooltip>
        <Tooltip content="Start over (R)">
          <Button size="icon" variant="secondary" onClick={reset} aria-label="Start over">
            <Icon icon={RotateCcw} size="md" />
          </Button>
        </Tooltip>
        <span
          className="text-caption border-line bg-surface rounded-field border-2 px-2 py-1 font-mono font-bold whitespace-nowrap tabular-nums"
          aria-label="Clock"
        >
          {time.toFixed(1)} s
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Dropdown
          align="right"
          trigger={() => (
            <span className="text-caption border-line bg-surface-raised rounded-field font-display inline-flex h-12 items-center gap-1 border-2 px-3 font-semibold">
              {speed}×
              <Icon icon={ChevronDown} size="xs" />
            </span>
          )}
          items={SPEED_OPTIONS.map((option) => ({
            id: String(option),
            label: `${option}× — ${speedLabel[option] ?? ''}`,
            onSelect: () => setSpeed(option),
          }))}
        />
        <Tooltip content={fullscreen ? 'Exit full screen' : 'Full screen'}>
          <Button
            size="icon"
            variant="secondary"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
          >
            <Icon icon={fullscreen ? Minimize : Maximize} size="md" />
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
