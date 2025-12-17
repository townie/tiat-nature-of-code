import type { NBodyWorld, Entity } from "../components"
import {
  BLACKHOLE_DEACTIVATE_THRESHOLD,
  BLACKHOLE_ACTIVATE_THRESHOLD,
  BLACKHOLE_MAX_MASS,
  BLACKHOLE_VACUUM_RADIUS,
  PAIR_PROXIMITY_THRESHOLD,
} from "../constants"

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
 * Blackhole system: vacuum up lonely bodies and toggle active state.
 */
export function blackholeSystem(world: NBodyWorld): void {
  const blackhole = world.with("isBlackhole", "position", "mass").first
  if (!blackhole) return

  const bodies = world.with("position", "velocity", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)
  const bodyCount = regularBodies.length

  // Adjust blackhole state based on body count
  if (bodyCount < BLACKHOLE_DEACTIVATE_THRESHOLD) {
    blackhole.isActive = false
    blackhole.mass = 0
  } else if (bodyCount >= BLACKHOLE_ACTIVATE_THRESHOLD) {
    blackhole.isActive = true
    blackhole.mass = BLACKHOLE_MAX_MASS
  }

  if (!blackhole.isActive) return

  // Find bodies to delete
  const toDelete: Entity[] = []

  for (const body of regularBodies) {
    const dx = body.position!.x - blackhole.position!.x
    const dy = body.position!.y - blackhole.position!.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    // Delete if too close to blackhole
    if (dist < BLACKHOLE_VACUUM_RADIUS) {
      toDelete.push(body)
    }
    // Delete if no same-colored partner nearby
    else if (!hasNearbyPartner(body, regularBodies, PAIR_PROXIMITY_THRESHOLD)) {
      toDelete.push(body)
    }
  }

  // Remove consumed bodies
  for (const entity of toDelete) {
    world.remove(entity)
  }
}
