import type { NBodyWorld, Vec2 } from "../components"
import { G, MIN_FORCE_DISTANCE } from "../constants"

/**
 * Calculate gravitational forces between all body pairs.
 * Updates acceleration on each entity.
 */
export function gravitySystem(world: NBodyWorld): void {
  const bodies = world.with("position", "velocity", "mass")
  const blackhole = world.with("isBlackhole", "position", "mass").first

  // Initialize accelerations
  for (const entity of bodies) {
    if (!entity.acceleration) {
      entity.acceleration = { x: 0, y: 0 }
    } else {
      entity.acceleration.x = 0
      entity.acceleration.y = 0
    }
  }

  // Body-to-body gravity
  const entityList = [...bodies]
  for (let i = 0; i < entityList.length; i++) {
    for (let j = i + 1; j < entityList.length; j++) {
      const a = entityList[i]
      const b = entityList[j]

      // Skip blackhole (handled separately)
      if (a.isBlackhole || b.isBlackhole) continue

      const dx = b.position!.x - a.position!.x
      const dy = b.position!.y - a.position!.y
      let dist = Math.sqrt(dx * dx + dy * dy)

      // Prevent extreme forces at close range
      if (dist < MIN_FORCE_DISTANCE) dist = MIN_FORCE_DISTANCE

      // Force magnitude: F = G * m1 * m2 / r^2
      const forceMag = (G * a.mass! * b.mass!) / (dist * dist)

      // Unit vector from A to B
      const ux = dx / dist
      const uy = dy / dist

      // Acceleration on A (toward B): a = F / m
      a.acceleration!.x += (ux * forceMag) / a.mass!
      a.acceleration!.y += (uy * forceMag) / a.mass!

      // Acceleration on B (toward A): equal and opposite
      b.acceleration!.x -= (ux * forceMag) / b.mass!
      b.acceleration!.y -= (uy * forceMag) / b.mass!
    }
  }

  // Blackhole gravity (if active)
  if (blackhole && blackhole.mass! > 0) {
    if (!blackhole.acceleration) {
      blackhole.acceleration = { x: 0, y: 0 }
    } else {
      blackhole.acceleration.x = 0
      blackhole.acceleration.y = 0
    }

    for (const body of bodies) {
      if (body.isBlackhole) continue

      const dx = blackhole.position!.x - body.position!.x
      const dy = blackhole.position!.y - body.position!.y
      let dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < MIN_FORCE_DISTANCE) dist = MIN_FORCE_DISTANCE

      const forceMag = (G * body.mass! * blackhole.mass!) / (dist * dist)
      const ux = dx / dist
      const uy = dy / dist

      // Body is pulled toward blackhole
      body.acceleration!.x += (ux * forceMag) / body.mass!
      body.acceleration!.y += (uy * forceMag) / body.mass!

      // Blackhole is pulled toward body (equal and opposite)
      blackhole.acceleration!.x -= (ux * forceMag) / blackhole.mass!
      blackhole.acceleration!.y -= (uy * forceMag) / blackhole.mass!
    }
  }
}
