import * as THREE from 'three'

import type {
  ParameterValues,
  RendererFactory,
  SimulationRenderer,
} from '@/features/simulations/engine/types'

/*
 * Three.js renderer adapter. This module is intentionally separate from the
 * engine core: simulations import it directly, so three.js is bundled into a
 * simulation's lazy chunk only — 2D simulations and the rest of the app never
 * pay for it.
 */

export interface ThreeContext {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  /** Rotation (radians) the student has dragged in; add it to your model's rotation. */
  drag: { x: number; y: number }
  /** HTML layer over the canvas for labels (top-left, pointer-events: none). */
  overlay: HTMLDivElement
}

interface ThreeOptions<S, P extends ParameterValues> {
  /**
   * Build the scene once (lights, meshes, materials). Return a cleanup
   * function if the scene holds resources beyond scene.clear() (geometries,
   * materials, textures).
   */
  setup: (ctx: ThreeContext) => void | (() => void)
  /** Mutate scene objects from the physics state; called every frame. */
  update: (ctx: ThreeContext, state: S, params: P, time: number) => void
  /** Initial camera position; defaults to a gentle three-quarter view. */
  cameraPosition?: [number, number, number]
  fov?: number
}

export function createThreeRenderer<S, P extends ParameterValues>(
  options: ThreeOptions<S, P>,
): RendererFactory<S, P> {
  return (): SimulationRenderer<S, P> => {
    let ctx: ThreeContext | null = null
    let cleanup: (() => void) | undefined

    return {
      mount(container) {
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.domElement.className = 'absolute inset-0 block h-full w-full'
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(options.fov ?? 50, 1, 0.1, 1000)
        camera.position.set(...(options.cameraPosition ?? [6, 4, 8]))
        camera.lookAt(0, 0, 0)

        const overlay = document.createElement('div')
        overlay.className =
          'text-ink bg-surface-raised/85 border-line rounded-field pointer-events-none absolute top-2 left-2 max-w-[calc(100%-1rem)] border-2 px-2.5 py-1 font-bold leading-snug empty:hidden'
        container.appendChild(overlay)

        ctx = { scene, camera, renderer, drag: { x: 0, y: 0 }, overlay }
        cleanup = options.setup(ctx) ?? undefined

        // Drag to rotate. pan-y keeps vertical swipes scrolling the page on
        // phones; horizontal drags (and any mouse drag) turn the model.
        const el = renderer.domElement
        el.style.touchAction = 'pan-y'
        el.style.cursor = 'grab'
        let last: { x: number; y: number } | null = null
        el.addEventListener('pointerdown', (e) => {
          last = { x: e.clientX, y: e.clientY }
          el.setPointerCapture(e.pointerId)
        })
        el.addEventListener('pointermove', (e) => {
          if (!last || !ctx) return
          ctx.drag.y += (e.clientX - last.x) * 0.012
          ctx.drag.x = THREE.MathUtils.clamp(ctx.drag.x + (e.clientY - last.y) * 0.012, -1.2, 1.2)
          last = { x: e.clientX, y: e.clientY }
        })
        const end = () => (last = null)
        el.addEventListener('pointerup', end)
        el.addEventListener('pointercancel', end)
      },

      resize({ width, height }) {
        if (!ctx || width === 0 || height === 0) return
        ctx.renderer.setSize(width, height, false)
        ctx.camera.aspect = width / height
        ctx.camera.updateProjectionMatrix()
      },

      draw(state, params, time) {
        if (!ctx) return
        options.update(ctx, state, params, time)
        ctx.renderer.render(ctx.scene, ctx.camera)
      },

      unmount() {
        if (!ctx) return
        cleanup?.()
        ctx.scene.clear()
        ctx.renderer.dispose()
        ctx.renderer.domElement.remove()
        ctx.overlay.remove()
        ctx = null
      },
    }
  }
}

/* ---- Cartoon look shared by 3D simulations: toon shading + ink outlines ---- */

const INK = 0x111111

/** Three-step toon ramp: flat, cartoon-like shading. */
export function toonRamp(): THREE.DataTexture {
  const ramp = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat)
  ramp.minFilter = THREE.NearestFilter
  ramp.magFilter = THREE.NearestFilter
  ramp.needsUpdate = true
  return ramp
}

/** A mesh plus its inverted-hull outline (a slightly bigger black back-face copy). */
export function outlined(
  geometry: THREE.BufferGeometry,
  color: number,
  ramp: THREE.Texture,
  grow: number,
): THREE.Group {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ color, gradientMap: ramp })))
  const hull = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
  )
  hull.scale.setScalar(grow)
  g.add(hull)
  return g
}

export function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose()
      ;(obj.material as THREE.Material).dispose()
    }
  })
  group.clear()
}
