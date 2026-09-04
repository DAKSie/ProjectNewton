/*
 * Shared 2D particle physics for simulations built on "particles in a box"
 * (states of matter, reaction kinetics, gas laws…). All helpers mutate in
 * place — at 240 physics steps/second, allocation-free stepping matters more
 * than purity, and the engine treats physics state as opaque anyway.
 */

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  m: number
  /** Free tag for the simulation's own species/phase bookkeeping. */
  kind: number
}

/** Uniformly random particles inside a box, with random headings. */
export function spawnParticles(
  count: number,
  boxW: number,
  boxH: number,
  speed: number,
  options: { r?: number; m?: number; kind?: number } = {},
): Particle[] {
  const { r = 1.2, m = 1, kind = 0 } = options
  return Array.from({ length: count }, () => {
    const heading = Math.random() * Math.PI * 2
    const s = speed * (0.5 + Math.random())
    return {
      x: r + Math.random() * (boxW - 2 * r),
      y: r + Math.random() * (boxH - 2 * r),
      vx: Math.cos(heading) * s,
      vy: Math.sin(heading) * s,
      r,
      m,
      kind,
    }
  })
}

/**
 * Reflect a particle off the box walls. Returns the impulse magnitude
 * delivered to the walls (used by the gas-laws pressure gauge).
 */
export function bounceWalls(p: Particle, boxW: number, boxH: number): number {
  let impulse = 0
  if (p.x - p.r < 0) {
    p.x = p.r
    impulse += 2 * p.m * Math.abs(p.vx)
    p.vx = Math.abs(p.vx)
  } else if (p.x + p.r > boxW) {
    p.x = boxW - p.r
    impulse += 2 * p.m * Math.abs(p.vx)
    p.vx = -Math.abs(p.vx)
  }
  if (p.y - p.r < 0) {
    p.y = p.r
    impulse += 2 * p.m * Math.abs(p.vy)
    p.vy = Math.abs(p.vy)
  } else if (p.y + p.r > boxH) {
    p.y = boxH - p.r
    impulse += 2 * p.m * Math.abs(p.vy)
    p.vy = -Math.abs(p.vy)
  }
  return impulse
}

/** Elastic collision response between two overlapping particles. */
export function collideElastic(a: Particle, b: Particle): void {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dist = Math.hypot(dx, dy)
  const minDist = a.r + b.r
  if (dist === 0 || dist >= minDist) return

  const nx = dx / dist
  const ny = dy / dist
  // Separate the overlap so pairs don't stick.
  const overlap = minDist - dist
  const total = a.m + b.m
  a.x -= nx * overlap * (b.m / total)
  a.y -= ny * overlap * (b.m / total)
  b.x += nx * overlap * (a.m / total)
  b.y += ny * overlap * (a.m / total)

  // 1D elastic collision along the collision normal.
  const va = a.vx * nx + a.vy * ny
  const vb = b.vx * nx + b.vy * ny
  if (va - vb <= 0) return // already separating
  const vaAfter = (va * (a.m - b.m) + 2 * b.m * vb) / total
  const vbAfter = (vb * (b.m - a.m) + 2 * a.m * va) / total
  a.vx += (vaAfter - va) * nx
  a.vy += (vaAfter - va) * ny
  b.vx += (vbAfter - vb) * nx
  b.vy += (vbAfter - vb) * ny
}

export function averageSpeed(particles: Particle[]): number {
  if (particles.length === 0) return 0
  let sum = 0
  for (const p of particles) sum += Math.hypot(p.vx, p.vy)
  return sum / particles.length
}

/**
 * Gradually drive the ensemble's average speed toward a target — a simple
 * thermostat, so temperature sliders act smoothly instead of teleporting
 * every velocity.
 */
export function thermostat(
  particles: Particle[],
  targetAvgSpeed: number,
  dt: number,
  rate = 2,
): void {
  const current = averageSpeed(particles)
  if (current === 0) {
    for (const p of particles) {
      const heading = Math.random() * Math.PI * 2
      p.vx = Math.cos(heading) * targetAvgSpeed
      p.vy = Math.sin(heading) * targetAvgSpeed
    }
    return
  }
  const factor = 1 + (targetAvgSpeed / current - 1) * Math.min(rate * dt, 1)
  for (const p of particles) {
    p.vx *= factor
    p.vy *= factor
  }
}
