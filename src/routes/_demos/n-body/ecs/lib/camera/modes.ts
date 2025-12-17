import type { NBodyWorld, Entity, Vec2 } from "../components"
import { kMeansClustering, type Cluster } from "./kmeans"
import type { CameraState } from "./index"

/**
 * Get center of mass of regular bodies.
 */
function getCenterOfMass(bodies: Entity[]): Vec2 {
  if (bodies.length === 0) return { x: 0, y: 0 }

  let totalMass = 0
  let comX = 0
  let comY = 0

  for (const body of bodies) {
    if (!body.position || !body.mass) continue
    totalMass += body.mass
    comX += body.mass * body.position.x
    comY += body.mass * body.position.y
  }

  if (totalMass === 0) return { x: 0, y: 0 }
  return { x: comX / totalMass, y: comY / totalMass }
}

/**
 * Set camera to show ALL bodies.
 */
export function setAllShot(
  camera: CameraState,
  world: NBodyWorld,
  screenWidth: number,
  screenHeight: number
): void {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)
  const blackhole = world.with("isBlackhole", "position").first

  if (regularBodies.length === 0 && !blackhole) return

  let minX = Infinity,
    maxX = -Infinity
  let minY = Infinity,
    maxY = -Infinity

  for (const body of regularBodies) {
    minX = Math.min(minX, body.position!.x)
    maxX = Math.max(maxX, body.position!.x)
    minY = Math.min(minY, body.position!.y)
    maxY = Math.max(maxY, body.position!.y)
  }

  // Include blackhole in bounds
  if (blackhole) {
    minX = Math.min(minX, blackhole.position!.x)
    maxX = Math.max(maxX, blackhole.position!.x)
    minY = Math.min(minY, blackhole.position!.y)
    maxY = Math.max(maxY, blackhole.position!.y)
  }

  const padding = 200
  minX -= padding
  maxX += padding
  minY -= padding
  maxY += padding

  camera.targetX = (minX + maxX) / 2
  camera.targetY = (minY + maxY) / 2

  const worldWidth = maxX - minX
  const worldHeight = maxY - minY
  const zoomX = screenWidth / worldWidth
  const zoomY = screenHeight / worldHeight
  camera.targetZoom = Math.min(zoomX, zoomY, 1.5)
  camera.targetZoom = Math.max(camera.targetZoom, 0.05)
}

/**
 * Set camera to focus on ONE random body.
 */
export function setFocusShot(camera: CameraState, world: NBodyWorld): Entity | null {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length === 0) return null

  const target = regularBodies[Math.floor(Math.random() * regularBodies.length)]
  camera.targetX = target.position!.x
  camera.targetY = target.position!.y
  camera.targetZoom = 1.5 + Math.random() * 1.0

  return target
}

/**
 * Set center of mass shot - zoom to show ~50% of bodies.
 */
export function setCOMShot(
  camera: CameraState,
  world: NBodyWorld,
  screenWidth: number,
  screenHeight: number
): void {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length === 0) return

  const com = getCenterOfMass(regularBodies)
  camera.targetX = com.x
  camera.targetY = com.y

  // Sort bodies by distance from COM
  const distances = regularBodies
    .map((body) => {
      const dx = body.position!.x - com.x
      const dy = body.position!.y - com.y
      return Math.sqrt(dx * dx + dy * dy)
    })
    .sort((a, b) => a - b)

  // Get distance that encompasses 50% of bodies
  const halfIndex = Math.floor(distances.length * 0.5)
  const radius = distances[halfIndex] || 500

  const viewRadius = radius + 200
  const zoomX = screenWidth / 2 / viewRadius
  const zoomY = screenHeight / 2 / viewRadius
  camera.targetZoom = Math.min(zoomX, zoomY, 2.0)
  camera.targetZoom = Math.max(camera.targetZoom, 0.1)
}

/**
 * Set blackhole shot - show blackhole with ~50% of bodies visible.
 */
export function setBlackholeShot(
  camera: CameraState,
  world: NBodyWorld,
  screenWidth: number,
  screenHeight: number
): void {
  const blackhole = world.with("isBlackhole", "position").first
  if (!blackhole) {
    setAllShot(camera, world, screenWidth, screenHeight)
    return
  }

  camera.targetX = blackhole.position!.x
  camera.targetY = blackhole.position!.y

  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length === 0) {
    camera.targetZoom = 1.0
    return
  }

  // Sort bodies by distance from blackhole
  const distances = regularBodies
    .map((body) => {
      const dx = body.position!.x - blackhole.position!.x
      const dy = body.position!.y - blackhole.position!.y
      return Math.sqrt(dx * dx + dy * dy)
    })
    .sort((a, b) => a - b)

  const halfIndex = Math.floor(distances.length * 0.5)
  const radius = distances[halfIndex] || 500

  const viewRadius = radius + 200
  const zoomX = screenWidth / 2 / viewRadius
  const zoomY = screenHeight / 2 / viewRadius
  camera.targetZoom = Math.min(zoomX, zoomY, 2.0)
  camera.targetZoom = Math.max(camera.targetZoom, 0.1)
}

/**
 * Set cluster shot - use k-means to find clusters and focus on one.
 */
export function setClusterShot(
  camera: CameraState,
  world: NBodyWorld,
  screenWidth: number,
  screenHeight: number
): Cluster | null {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length < 2) {
    setAllShot(camera, world, screenWidth, screenHeight)
    return null
  }

  // Pick random k between 2 and 10
  const maxK = Math.min(10, regularBodies.length)
  const k = 2 + Math.floor(Math.random() * (maxK - 1))

  const clusters = kMeansClustering(regularBodies, k)

  if (clusters.length === 0) {
    setAllShot(camera, world, screenWidth, screenHeight)
    return null
  }

  // Pick a random cluster
  const clusterIndices = clusters[Math.floor(Math.random() * clusters.length)]

  // Calculate cluster center and bounds
  let minX = Infinity,
    maxX = -Infinity
  let minY = Infinity,
    maxY = -Infinity
  let centerX = 0,
    centerY = 0

  const clusterBodies = clusterIndices.map((i) => regularBodies[i])
  for (const body of clusterBodies) {
    centerX += body.position!.x
    centerY += body.position!.y
    minX = Math.min(minX, body.position!.x)
    maxX = Math.max(maxX, body.position!.x)
    minY = Math.min(minY, body.position!.y)
    maxY = Math.max(maxY, body.position!.y)
  }
  centerX /= clusterBodies.length
  centerY /= clusterBodies.length

  camera.targetX = centerX
  camera.targetY = centerY

  // Calculate zoom to fit all cluster bodies
  const padding = 150
  const worldWidth = maxX - minX + padding * 2
  const worldHeight = maxY - minY + padding * 2

  const minSize = 300
  const effectiveWidth = Math.max(worldWidth, minSize)
  const effectiveHeight = Math.max(worldHeight, minSize)

  const zoomX = screenWidth / effectiveWidth
  const zoomY = screenHeight / effectiveHeight
  camera.targetZoom = Math.min(zoomX, zoomY, 2.5)
  camera.targetZoom = Math.max(camera.targetZoom, 0.1)

  return {
    bodyIndices: clusterIndices,
    center: { x: centerX, y: centerY },
  }
}
