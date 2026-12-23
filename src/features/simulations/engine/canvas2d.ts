import type {
  ParameterValues,
  RendererFactory,
  SimulationRenderer,
  ViewSize,
} from '@/features/simulations/engine/types'

/** World→screen mapping that fits a world box into the view with a margin. */
export interface WorldFit {
  scale: number
  toX: (worldX: number) => number
  toY: (worldY: number) => number
}

/**
 * Fit a world-unit box into the canvas so simulations stay resolution- and
 * aspect-ratio-independent. World y points up; screen y points down.
 */
export function fitWorld(
  view: { width: number; height: number },
  worldW: number,
  worldH: number,
  margin = 24,
): WorldFit {
  const scale = Math.min((view.width - margin * 2) / worldW, (view.height - margin * 2) / worldH)
  const offsetX = (view.width - worldW * scale) / 2
  const offsetY = (view.height - worldH * scale) / 2
  return {
    scale,
    toX: (wx) => offsetX + wx * scale,
    toY: (wy) => view.height - offsetY - wy * scale,
  }
}

interface Canvas2DOptions<S, P extends ParameterValues> {
  /**
   * Draw one frame. The context is already DPR-scaled, so draw in CSS pixels;
   * the canvas is cleared before each call.
   */
  draw: (ctx: CanvasRenderingContext2D, view: ViewSize, state: S, params: P, time: number) => void
}

/**
 * Canvas 2D renderer adapter. Owns the <canvas> element, device-pixel-ratio
 * scaling, resizing, and per-frame clearing — simulation authors only write
 * the draw function.
 */
export function createCanvas2DRenderer<S, P extends ParameterValues>(
  options: Canvas2DOptions<S, P>,
): RendererFactory<S, P> {
  return (): SimulationRenderer<S, P> => {
    let canvas: HTMLCanvasElement | null = null
    let ctx: CanvasRenderingContext2D | null = null
    let view: ViewSize = { width: 0, height: 0, dpr: 1 }

    return {
      mount(container) {
        canvas = document.createElement('canvas')
        // Absolute: the stage's flex height is not a definite size for % heights.
        canvas.className = 'absolute inset-0 block h-full w-full'
        container.appendChild(canvas)
        ctx = canvas.getContext('2d')
      },

      resize(size) {
        view = size
        if (!canvas) return
        canvas.width = Math.max(1, Math.round(size.width * size.dpr))
        canvas.height = Math.max(1, Math.round(size.height * size.dpr))
      },

      draw(state, params, time) {
        if (!ctx || view.width === 0) return
        ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        ctx.clearRect(0, 0, view.width, view.height)
        options.draw(ctx, view, state, params, time)
      },

      unmount() {
        canvas?.remove()
        canvas = null
        ctx = null
      },
    }
  }
}
