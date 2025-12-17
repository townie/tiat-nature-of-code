import type { NBodyWorld, Entity, Vec2 } from "../components"
import {
  COLORS,
  PAIR_MASS_MIN,
  PAIR_MASS_MAX,
  BLACKHOLE_SPAWN_THRESHOLD,
  BLACKHOLE_MAX_MASS,
} from "../constants"

export type SpawnStats = {
  totalSpawned: number
}

/**
 * Create a regular body entity.
 */
export function createBody(
  world: NBodyWorld,
  x: number,
  y: number,
  vx: number,
  vy: number,
  mass: number,
  color: [number, number, number]
): Entity {
  return world.add({
    position: { x, y },
    velocity: { x: vx, y: vy },
    mass,
    color,
    trail: [],
  })
}

/**
 * Create the blackhole entity at a position.
 */
export function createBlackhole(
  world: NBodyWorld,
  x: number = 0,
  y: number = 0
): Entity {
  return world.add({
    position: { x, y },
    velocity: { x: 0, y: 0 },
    mass: BLACKHOLE_MAX_MASS,
    isBlackhole: true,
    isActive: true,
    color: [20, 0, 40], // Dark purple
    trail: [],
  })
}

/**
 * Get center of mass of all regular bodies.
 */
export function getCenterOfMass(world: NBodyWorld): Vec2 {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length === 0) {
    return { x: 0, y: 0 }
  }

  let totalMass = 0
  let comX = 0
  let comY = 0

  for (const body of regularBodies) {
    totalMass += body.mass!
    comX += body.mass! * body.position!.x
    comY += body.mass! * body.position!.y
  }

  return { x: comX / totalMass, y: comY / totalMass }
}

/**
 * Spawn a pair of bodies near each other with the same color.
 */
export function spawnBodyPair(
  world: NBodyWorld,
  stats: SpawnStats,
  camX: number,
  camY: number
): void {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  // Determine spawn location
  let centerX: number
  let centerY: number

  if (regularBodies.length > 0) {
    // Spawn near a random existing body
    const randomBody =
      regularBodies[Math.floor(Math.random() * regularBodies.length)]
    centerX = randomBody.position!.x + (Math.random() - 0.5) * 300
    centerY = randomBody.position!.y + (Math.random() - 0.5) * 300
  } else {
    // First pair spawns at camera center
    centerX = camX
    centerY = camY
  }

  // Random distance between the pair (30-150 pixels)
  const distance = 30 + Math.random() * 120
  const angle = Math.random() * Math.PI * 2

  const offsetX = Math.cos(angle) * (distance / 2)
  const offsetY = Math.sin(angle) * (distance / 2)

  // Random masses
  const mass1 = PAIR_MASS_MIN + Math.random() * (PAIR_MASS_MAX - PAIR_MASS_MIN)
  const mass2 = PAIR_MASS_MIN + Math.random() * (PAIR_MASS_MAX - PAIR_MASS_MIN)

  // Small random velocities
  const vx1 = (Math.random() - 0.5) * 2
  const vy1 = (Math.random() - 0.5) * 2
  const vx2 = (Math.random() - 0.5) * 2
  const vy2 = (Math.random() - 0.5) * 2

  // Both bodies share the same color
  const colorIndex = Math.floor(stats.totalSpawned / 2) % COLORS.length
  const pairColor = COLORS[colorIndex]

  createBody(
    world,
    centerX - offsetX,
    centerY - offsetY,
    vx1,
    vy1,
    mass1,
    pairColor
  )

  createBody(
    world,
    centerX + offsetX,
    centerY + offsetY,
    vx2,
    vy2,
    mass2,
    pairColor
  )

  stats.totalSpawned += 2

  // Create blackhole once threshold is reached
  const blackhole = world.with("isBlackhole").first
  if (!blackhole && stats.totalSpawned >= BLACKHOLE_SPAWN_THRESHOLD) {
    createBlackhole(world, 0, 0)
  }
}

/**
 * Toggle blackhole on/off.
 */
export function toggleBlackhole(world: NBodyWorld): void {
  const blackhole = world.with("isBlackhole").first

  if (blackhole) {
    // Turn off - remove blackhole
    world.remove(blackhole)
  } else {
    // Turn on - create at center of mass or origin
    const com = getCenterOfMass(world)
    createBlackhole(world, com.x, com.y)
  }
}
