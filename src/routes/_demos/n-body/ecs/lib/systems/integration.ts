import type { NBodyWorld } from "../components"
import { DT } from "../constants"

/**
 * Euler integration: update velocity from acceleration, position from velocity.
 */
export function integrationSystem(world: NBodyWorld, dt: number = DT): void {
  const bodies = world.with("position", "velocity", "acceleration")

  for (const entity of bodies) {
    // Update velocity: v += a * dt
    entity.velocity!.x += entity.acceleration!.x * dt
    entity.velocity!.y += entity.acceleration!.y * dt

    // Update position: p += v * dt
    entity.position!.x += entity.velocity!.x * dt
    entity.position!.y += entity.velocity!.y * dt
  }
}
