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
        renderer.domElement.className = 'block h-full w-full'
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(options.fov ?? 50, 1, 0.1, 1000)
        camera.position.set(...(options.cameraPosition ?? [6, 4, 8]))
        camera.lookAt(0, 0, 0)

        ctx = { scene, camera, renderer }
        cleanup = options.setup(ctx) ?? undefined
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
        ctx = null
      },
    }
  }
}
