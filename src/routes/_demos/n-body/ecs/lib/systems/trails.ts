import type { NBodyWorld } from "../components"
import { MAX_TRAIL_LENGTH } from "../constants"

/**
 * Record trail positions and prune old entries.
 */
export function trailSystem(
  world: NBodyWorld,
  maxLength: number = MAX_TRAIL_LENGTH
): void {
  const bodies = world.with("position", "trail")

  for (const entity of bodies) {
    // Add current position to trail
    entity.trail!.push({ x: entity.position!.x, y: entity.position!.y })

    // Prune if too long
    while (entity.trail!.length > maxLength) {
      entity.trail!.shift()
    }
  }
}
