import type {
  ParameterValues,
  RendererFactory,
  SimulationRenderer,
} from '@/features/simulations/engine/types'

/*
 * Interactive SVG renderer adapter — the third rendering backend alongside
 * Canvas 2D and Three.js. It is purpose-built for diagrams (anatomy, cells,
 * ecosystems): declarative vector art, hover-to-focus labels, click-to-pin,
 * and smooth pan/zoom.
 *
 * The adapter owns everything interactive so simulations stay declarative:
 *   - Zoom/pan by mutating the SVG viewBox, lerped toward a target every frame
 *     (the engine calls draw() continuously, so transitions come for free).
 *   - Hover/pin focus by toggling classes on [data-part] shapes; the rest dim
 *     via a single .is-dimming class (styling lives in index.css).
 *   - A floating tooltip and a persistent info panel, both built from the
 *     parts registered in build().
 *
 * Authors implement build() (create shapes, tag interactive ones with
 * data-part, register descriptions) and optionally update() for animation.
 */

const SVG_NS = 'http://www.w3.org/2000/svg'

export interface SvgPart {
  /** Matches the data-part attribute on one or more shapes. */
  id: string
  label: string
  description: string
}

type AttrValue = string | number
type Attrs = Record<string, AttrValue>

export interface SvgContext {
  svg: SVGSVGElement
  /** The pan/zoom transform group — append all content here. */
  scene: SVGGElement
  /** Scratch space for build() → update() to share element references. */
  data: Record<string, unknown>
  /** Create a namespaced SVG element, set attributes, and append it. */
  el: <K extends keyof SVGElementTagNameMap>(
    tag: K,
    attrs?: Attrs,
    parent?: Element,
  ) => SVGElementTagNameMap[K]
  /** Convenience for <text>. */
  text: (content: string, attrs?: Attrs) => SVGTextElement
  /**
   * Inline a piece of vector art (raw SVG markup) as a nested <svg>. Set x/y/
   * width/height to place it; `style: 'color:…'` recolors single-color art.
   */
  art: (markup: string, attrs?: Attrs, parent?: Element) => SVGSVGElement
  /** Register the interactive parts (label + description) for this scene. */
  setParts: (parts: SvgPart[]) => void
}

interface SvgOptions<S, P extends ParameterValues> {
  /** Coordinate system: [minX, minY, width, height]. */
  viewBox: [number, number, number, number]
  /** When this string changes the scene is cleared and build() re-runs. */
  key?: (params: P) => string
  /** Create the scene. Called on mount and whenever key() changes. */
  build: (ctx: SvgContext, params: P) => void
  /** Per-frame animation. Mutate elements created in build(). */
  update?: (ctx: SvgContext, state: S, params: P, time: number) => void
  /** Enable wheel-zoom / drag-pan (default true). */
  zoom?: boolean
  /** Hint shown at the bottom of the stage (keep it device-neutral). */
  hint?: string
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function createSvgRenderer<S, P extends ParameterValues>(
  options: SvgOptions<S, P>,
): RendererFactory<S, P> {
  const zoomEnabled = options.zoom ?? true

  return (): SimulationRenderer<S, P> => {
    const [bx, by, bw, bh] = options.viewBox
    const cur = { x: bx, y: by, w: bw, h: bh }
    const target = { ...cur }

    let wrapper: HTMLDivElement | null = null
    let svg: SVGSVGElement | null = null
    let scene: SVGGElement | null = null
    let tooltip: HTMLDivElement | null = null
    let infoPanel: HTMLDivElement | null = null
    let infoTitle: HTMLDivElement | null = null
    let infoBody: HTMLParagraphElement | null = null
    let hint: HTMLDivElement | null = null

    const parts = new Map<string, SvgPart>()
    const data: Record<string, unknown> = {}
    let builtKey = '\u0000' // sentinel so the first draw always builds
    let hoverId: string | null = null
    let pinId: string | null = null

    let pointerDown = false
    let dragging = false
    let downX = 0
    let downY = 0

    const el = <K extends keyof SVGElementTagNameMap>(
      tag: K,
      attrs: Attrs = {},
      parent: Element = scene!,
    ): SVGElementTagNameMap[K] => {
      const node = document.createElementNS(SVG_NS, tag)
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
      parent.appendChild(node)
      return node
    }

    const text = (content: string, attrs: Attrs = {}): SVGTextElement => {
      const node = el('text', attrs)
      node.textContent = content
      return node
    }

    const art = (markup: string, attrs: Attrs = {}, parent: Element = scene!): SVGSVGElement => {
      const doc = new DOMParser().parseFromString(markup, 'image/svg+xml')
      const node = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement
      node.removeAttribute('width')
      node.removeAttribute('height')
      node.setAttribute('overflow', 'visible')
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
      parent.appendChild(node)
      return node
    }

    const setParts = (list: SvgPart[]) => {
      parts.clear()
      for (const p of list) parts.set(p.id, p)
    }

    const ctx: SvgContext = {
      get svg() {
        return svg!
      },
      get scene() {
        return scene!
      },
      data,
      el,
      text,
      art,
      setParts,
    }

    /* ---- Focus (hover + pin) ------------------------------------------- */

    const applyFocus = () => {
      if (!svg || !scene) return
      const id = hoverId ?? pinId
      scene
        .querySelectorAll('[data-part].is-active')
        .forEach((node) => node.classList.remove('is-active'))

      if (id) {
        // The "press any part" hint has done its job once something is pressed.
        if (pinId) hint?.remove()
        scene
          .querySelectorAll(`[data-part="${CSS.escape(id)}"]`)
          .forEach((node) => node.classList.add('is-active'))
        svg.classList.add('is-dimming')
        const part = parts.get(id)
        if (part && infoTitle && infoBody && infoPanel) {
          infoTitle.textContent = part.label
          infoBody.textContent = part.description
          infoPanel.classList.remove('pointer-events-none', 'opacity-0', 'translate-y-2')
        }
      } else {
        svg.classList.remove('is-dimming')
        infoPanel?.classList.add('pointer-events-none', 'opacity-0', 'translate-y-2')
      }
    }

    const showTooltip = (id: string, clientX: number, clientY: number) => {
      if (!tooltip || !wrapper) return
      const part = parts.get(id)
      if (!part) return
      const rect = wrapper.getBoundingClientRect()
      tooltip.textContent = part.label
      tooltip.style.left = `${clientX - rect.left}px`
      tooltip.style.top = `${clientY - rect.top}px`
      tooltip.classList.remove('opacity-0')
    }
    const hideTooltip = () => tooltip?.classList.add('opacity-0')

    /* ---- Pointer interaction ------------------------------------------- */

    const partIdAt = (targetEl: EventTarget | null): string | null => {
      const node = (targetEl as Element | null)?.closest('[data-part]')
      return node?.getAttribute('data-part') ?? null
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!svg) return
      if (pointerDown && zoomEnabled) {
        const dx = e.clientX - downX
        const dy = e.clientY - downY
        if (!dragging && Math.hypot(dx, dy) > 4) dragging = true
        if (dragging) {
          const rect = svg.getBoundingClientRect()
          target.x -= (dx / rect.width) * cur.w
          target.y -= (dy / rect.height) * cur.h
          clampTarget()
          downX = e.clientX
          downY = e.clientY
          hideTooltip()
        }
        return
      }
      const id = partIdAt(e.target)
      if (id !== hoverId) {
        hoverId = id
        applyFocus()
      }
      if (id) showTooltip(id, e.clientX, e.clientY)
      else hideTooltip()
    }

    const onPointerLeave = () => {
      hoverId = null
      applyFocus()
      hideTooltip()
    }

    const onPointerDown = (e: PointerEvent) => {
      // Touch: taps only, never pan — a finger on the diagram must still scroll
      // the page on phones (zoom has its own +/− buttons).
      pointerDown = e.pointerType !== 'touch'
      dragging = false
      downX = e.clientX
      downY = e.clientY
      if (pointerDown) svg?.setPointerCapture(e.pointerId)
    }

    const onPointerUp = (e: PointerEvent) => {
      if (pointerDown) svg?.releasePointerCapture?.(e.pointerId)
      if (!dragging) {
        const id = partIdAt(e.target)
        pinId = id && id === pinId ? null : id
        applyFocus()
      }
      pointerDown = false
      dragging = false
    }

    const clampTarget = () => {
      const minScale = 0.3
      const maxScale = 1.15
      target.w = clamp(target.w, bw * minScale, bw * maxScale)
      target.h = clamp(target.h, bh * minScale, bh * maxScale)
      target.x = clamp(target.x, bx - bw * 0.3, bx + bw - target.w + bw * 0.3)
      target.y = clamp(target.y, by - bh * 0.3, by + bh - target.h + bh * 0.3)
    }

    const onWheel = (e: WheelEvent) => {
      if (!svg || !zoomEnabled) return
      e.preventDefault()
      const rect = svg.getBoundingClientRect()
      const px = (e.clientX - rect.left) / rect.width
      const py = (e.clientY - rect.top) / rect.height
      const factor = e.deltaY < 0 ? 0.85 : 1 / 0.85
      const nw = target.w * factor
      const nh = target.h * factor
      target.x += (target.w - nw) * px
      target.y += (target.h - nh) * py
      target.w = nw
      target.h = nh
      clampTarget()
    }

    const zoomBy = (factor: number) => {
      const cx = target.x + target.w / 2
      const cy = target.y + target.h / 2
      target.w *= factor
      target.h *= factor
      target.x = cx - target.w / 2
      target.y = cy - target.h / 2
      clampTarget()
    }
    const resetView = () => {
      target.x = bx
      target.y = by
      target.w = bw
      target.h = bh
    }

    /* ---- Overlay chrome (zoom buttons, tooltip, info panel) ------------- */

    const buildOverlay = () => {
      if (!wrapper) return

      if (zoomEnabled) {
        const controls = document.createElement('div')
        controls.className = 'absolute right-3 top-3 flex flex-col gap-1.5'
        const mkButton = (label: string, title: string, onClick: () => void) => {
          const b = document.createElement('button')
          b.type = 'button'
          b.title = title
          b.setAttribute('aria-label', title)
          b.textContent = label
          b.className =
            'brutal focus-ring flex size-9 items-center justify-center rounded-field text-ink text-title font-bold pressable hover:bg-highlight hover:text-on-color'
          b.addEventListener('click', onClick)
          controls.appendChild(b)
        }
        mkButton('+', 'Zoom in', () => zoomBy(0.8))
        mkButton('\u2212', 'Zoom out', () => zoomBy(1.25))
        mkButton('\u2302', 'Reset view', resetView)
        wrapper.appendChild(controls)
      }

      tooltip = document.createElement('div')
      tooltip.className =
        'brutal text-caption text-ink pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-field px-2.5 py-1 font-bold opacity-0 transition-opacity duration-150'
      wrapper.appendChild(tooltip)

      infoPanel = document.createElement('div')
      infoPanel.className =
        'brutal pointer-events-none absolute bottom-3 left-3 max-w-xs translate-y-2 rounded-panel p-4 opacity-0 transition-all duration-300'
      infoTitle = document.createElement('div')
      infoTitle.className = 'text-title text-ink mb-1'
      infoBody = document.createElement('p')
      infoBody.className = 'text-caption text-ink-muted leading-relaxed'
      infoPanel.append(infoTitle, infoBody)
      wrapper.appendChild(infoPanel)

      hint = document.createElement('div')
      hint.className =
        'text-caption text-ink bg-surface-raised/85 border-line rounded-field pointer-events-none absolute right-3 bottom-3 border-2 px-2 py-0.5 font-bold'
      hint.textContent = options.hint ?? 'Press any part!'
      wrapper.appendChild(hint)
    }

    /* ---- Renderer interface -------------------------------------------- */

    return {
      mount(container) {
        wrapper = document.createElement('div')
        // Absolute: a % height would collapse to 0 inside the stage's flex column.
        wrapper.className = 'absolute inset-0 overflow-hidden'

        svg = document.createElementNS(SVG_NS, 'svg')
        svg.setAttribute('class', 'bio-svg absolute inset-0 h-full w-full')
        svg.setAttribute('viewBox', `${cur.x} ${cur.y} ${cur.w} ${cur.h}`)
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')

        scene = document.createElementNS(SVG_NS, 'g')
        svg.appendChild(scene)
        wrapper.appendChild(svg)
        container.appendChild(wrapper)

        buildOverlay()

        svg.addEventListener('pointermove', onPointerMove)
        svg.addEventListener('pointerleave', onPointerLeave)
        svg.addEventListener('pointerdown', onPointerDown)
        svg.addEventListener('pointerup', onPointerUp)
        if (zoomEnabled) svg.addEventListener('wheel', onWheel, { passive: false })
      },

      resize() {
        // SVG scales itself via viewBox + preserveAspectRatio — nothing to do.
      },

      selection: () => pinId,

      draw(state, params, time) {
        if (!svg || !scene) return

        const key = options.key ? options.key(params) : ''
        if (key !== builtKey) {
          scene.replaceChildren()
          parts.clear()
          hoverId = null
          pinId = null
          for (const k of Object.keys(data)) delete data[k]
          options.build(ctx, params)
          builtKey = key
          applyFocus()
        }

        // Lerp the viewBox toward its target for smooth zoom/pan.
        const ease = 0.18
        cur.x += (target.x - cur.x) * ease
        cur.y += (target.y - cur.y) * ease
        cur.w += (target.w - cur.w) * ease
        cur.h += (target.h - cur.h) * ease
        svg.setAttribute('viewBox', `${cur.x} ${cur.y} ${cur.w} ${cur.h}`)

        options.update?.(ctx, state, params, time)
      },

      unmount() {
        if (svg) {
          svg.removeEventListener('pointermove', onPointerMove)
          svg.removeEventListener('pointerleave', onPointerLeave)
          svg.removeEventListener('pointerdown', onPointerDown)
          svg.removeEventListener('pointerup', onPointerUp)
          svg.removeEventListener('wheel', onWheel)
        }
        wrapper?.remove()
        wrapper = svg = scene = tooltip = infoPanel = infoTitle = infoBody = hint = null
        parts.clear()
      },
    }
  }
}
