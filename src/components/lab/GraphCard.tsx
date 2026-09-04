import { LineChart } from 'lucide-react'

import { Card, CardDescription, CardHeader, CardTitle, Icon } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface GraphSeries {
  id: string
  label: string
  /** CSS color; defaults to the theme accent. */
  color?: string
  points: Array<{ x: number; y: number }>
}

interface GraphCardProps {
  title: string
  description?: string
  xLabel?: string
  yLabel?: string
  series: GraphSeries[]
  height?: number
  className?: string
}

const W = 600
const PAD = 12

function toPath(points: GraphSeries['points'], bounds: ReturnType<typeof getBounds>, h: number) {
  return points
    .map((p, i) => {
      const x = PAD + ((p.x - bounds.minX) / bounds.spanX) * (W - PAD * 2)
      const y = h - PAD - ((p.y - bounds.minY) / bounds.spanY) * (h - PAD * 2)
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
}

function getBounds(series: GraphSeries[]) {
  const all = series.flatMap((s) => s.points)
  const xs = all.map((p) => p.x)
  const ys = all.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  return { minX, minY, spanX: maxX - minX || 1, spanY: maxY - minY || 1 }
}

/**
 * Plot container for simulation output. Renders series as SVG polylines with
 * a dotted grid; simulations feed it live data each frame. Zero chart deps —
 * simulations that need richer plots can still slot custom SVG in later.
 */
export function GraphCard({
  title,
  description,
  xLabel,
  yLabel,
  series,
  height = 240,
  className,
}: GraphCardProps) {
  const hasData = series.some((s) => s.points.length > 1)
  const bounds = hasData ? getBounds(series) : null

  return (
    <Card className={cn('flex flex-col gap-1', className)}>
      <CardHeader className="mb-2">
        <div>
          <CardTitle className="text-body font-semibold">{title}</CardTitle>
          {description && <CardDescription className="mt-0.5">{description}</CardDescription>}
        </div>
        {series.length > 1 && (
          <div className="flex flex-wrap items-center gap-3">
            {series.map((s) => (
              <span key={s.id} className="text-caption text-ink-muted flex items-center gap-1.5">
                <span
                  className="size-2 rounded-full"
                  style={{ background: s.color ?? 'var(--accent)' }}
                  aria-hidden
                />
                {s.label}
              </span>
            ))}
          </div>
        )}
      </CardHeader>

      {yLabel && <span className="overline-label">{yLabel}</span>}

      {hasData && bounds ? (
        <svg
          viewBox={`0 0 ${W} ${height}`}
          className="w-full"
          role="img"
          aria-label={`${title} graph`}
        >
          {/* Dotted horizontal gridlines */}
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={PAD}
              x2={W - PAD}
              y1={height * f}
              y2={height * f}
              stroke="var(--line)"
              strokeDasharray="2 6"
            />
          ))}
          {series.map((s) => (
            <path
              key={s.id}
              d={toPath(s.points, bounds, height)}
              fill="none"
              stroke={s.color ?? 'var(--accent)'}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      ) : (
        <div
          className="text-ink-faint flex flex-col items-center justify-center gap-2"
          style={{ height }}
        >
          <Icon icon={LineChart} size="lg" />
          <p className="text-caption">Data will appear once the simulation runs</p>
        </div>
      )}

      {xLabel && <span className="overline-label self-end">{xLabel}</span>}
    </Card>
  )
}
