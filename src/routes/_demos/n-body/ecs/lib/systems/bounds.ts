import type { NBodyWorld, Entity, Vec2 } from "../components"
import { ESCAPE_RADIUS, PAIR_PROXIMITY_THRESHOLD } from "../constants"

export type EscapeStats = {
  success: number
  failed: number
}

/**
 * Check if a body has a same-colored partner within range.
 */
function hasNearbyPartner(
  body: Entity,
  allBodies: Entity[],
  threshold: number
): boolean {
  if (!body.color) return false

  for (const other of allBodies) {
    if (other === body || !other.color || !other.position || !body.position)
      continue

    // Check if same color
    if (
      body.color[0] === other.color[0] &&
      body.color[1] === other.color[1] &&
      body.color[2] === other.color[2]
    ) {
      const dx = body.position.x - other.position.x
      const dy = body.position.y - other.position.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist <= threshold) {
        return true
      }
    }
  }
  return false
}

/**
 * Remove bodies that have escaped beyond the boundary.
 * Track successful (with partner) vs failed (alone) escapes.
 */
export function boundsSystem(
  world: NBodyWorld,
  stats: EscapeStats,
  escapeRadius: number = ESCAPE_RADIUS
): void {
  const bodies = world.with("position", "velocity", "mass")
  const blackhole = world.with("isBlackhole", "position").first

  // Use blackhole position as center if it exists, otherwise origin
  const center: Vec2 = blackhole?.position ?? { x: 0, y: 0 }

  const allBodies = [...bodies].filter((b) => !b.isBlackhole)
  const toRemove: Entity[] = []

  for (const body of allBodies) {
    const dx = body.position!.x - center.x
    const dy = body.position!.y - center.y
    const distFromCenter = Math.sqrt(dx * dx + dy * dy)

    if (distFromCenter > escapeRadius) {
      toRemove.push(body)

      // Determine if escape was successful
      if (hasNearbyPartner(body, allBodies, PAIR_PROXIMITY_THRESHOLD)) {
        stats.success++
      } else {
        stats.failed++
      }
    }
  }

  // Remove escaped bodies
  for (const entity of toRemove) {
    world.remove(entity)
  }
}
