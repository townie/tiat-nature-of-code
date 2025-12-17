import type { NBodyWorld, Entity, Vec2 } from "../components"
import { PAN_SMOOTHING, ZOOM_SMOOTHING, MIN_CAMERA_DURATION, MAX_SIMULATION_TIME } from "../constants"
import {
  setAllShot,
  setFocusShot,
  setCOMShot,
  setBlackholeShot,
  setClusterShot,
} from "./modes"
import type { Cluster } from "./kmeans"

export type CameraMode = "all" | "focus" | "com" | "blackhole" | "cluster"

export const CAMERA_MODES: CameraMode[] = [
  "all",
  "focus",
  "com",
  "blackhole",
  "cluster",
]

export type CameraState = {
  // Current position
  x: number
  y: number
  zoom: number

  // Target position (for smooth interpolation)
  targetX: number
  targetY: number
  targetZoom: number

  // Mode state
  mode: CameraMode
  manualMode: CameraMode | null
  paused: boolean
  duration: number
  lastChange: number
  simulationStart: number

  // Follow target for focus mode
  followTarget: Entity | null

  // Current cluster for cluster mode
  currentCluster: Cluster | null
}

export function createCameraState(
  initialX: number,
  initialY: number
): CameraState {
  const now = Date.now()
  return {
    x: initialX,
    y: initialY,
    zoom: 1,
    targetX: initialX,
    targetY: initialY,
    targetZoom: 1,
    mode: "all",
    manualMode: null,
    paused: false,
    duration: 5000,
    lastChange: now,
    simulationStart: now,
    followTarget: null,
    currentCluster: null,
  }
}

/**
 * Smoothly interpolate camera position toward target.
 */
export function updateCameraPosition(camera: CameraState): void {
  camera.x += (camera.targetX - camera.x) * PAN_SMOOTHING
  camera.y += (camera.targetY - camera.y) * PAN_SMOOTHING
  camera.zoom += (camera.targetZoom - camera.zoom) * ZOOM_SMOOTHING
}

/**
 * Update camera for dynamic follow modes.
 */
export function updateFollowCamera(camera: CameraState, world: NBodyWorld): void {
  if (camera.followTarget && camera.mode === "focus") {
    if (camera.followTarget.position) {
      camera.targetX = camera.followTarget.position.x
      camera.targetY = camera.followTarget.position.y
    }
  } else if (camera.mode === "com") {
    const bodies = world.with("position", "mass")
    const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

    if (regularBodies.length > 0) {
      let totalMass = 0,
        comX = 0,
        comY = 0
      for (const body of regularBodies) {
        totalMass += body.mass!
        comX += body.mass! * body.position!.x
        comY += body.mass! * body.position!.y
      }
      camera.targetX = comX / totalMass
      camera.targetY = comY / totalMass
    }
  } else if (camera.mode === "blackhole") {
    const blackhole = world.with("isBlackhole", "position").first
    if (blackhole) {
      camera.targetX = blackhole.position!.x
      camera.targetY = blackhole.position!.y
    }
  }
  // Cluster mode doesn't track dynamically
}

/**
 * Set camera mode manually.
 */
export function setCameraMode(
  camera: CameraState,
  mode: CameraMode | null,
  world: NBodyWorld,
  screenWidth: number,
  screenHeight: number
): void {
  if (mode === null) {
    camera.manualMode = null
    return
  }

  camera.manualMode = mode
  camera.mode = mode
  camera.lastChange = Date.now()

  switch (mode) {
    case "all":
      setAllShot(camera, world, screenWidth, screenHeight)
      break
    case "focus":
      camera.followTarget = setFocusShot(camera, world)
      break
    case "com":
      setCOMShot(camera, world, screenWidth, screenHeight)
      break
    case "blackhole":
      setBlackholeShot(camera, world, screenWidth, screenHeight)
      break
    case "cluster":
      camera.currentCluster = setClusterShot(
        camera,
        world,
        screenWidth,
        screenHeight
      )
      break
  }
}

/**
 * Choose a cinematic camera angle automatically.
 */
export function chooseCameraShot(
  camera: CameraState,
  world: NBodyWorld,
  screenWidth: number,
  screenHeight: number
): void {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length === 0) return
  if (camera.paused || camera.manualMode !== null) return

  const now = Date.now()
  if (now - camera.lastChange < MIN_CAMERA_DURATION) return

  const elapsed = now - camera.simulationStart
  const widePreference = Math.min(elapsed / MAX_SIMULATION_TIME, 0.8)

  const roll = Math.random()
  const blackhole = world.with("isBlackhole").first

  // Priority: Blackhole when it exists (25% chance)
  if (blackhole && roll < 0.25) {
    camera.mode = "blackhole"
    camera.duration = 6000 + Math.random() * 4000
    setBlackholeShot(camera, world, screenWidth, screenHeight)
  }
  // Cluster mode (15% chance, needs at least 4 bodies)
  else if (regularBodies.length >= 4 && roll < 0.4) {
    camera.mode = "cluster"
    camera.duration = 6000 + Math.random() * 4000
    camera.currentCluster = setClusterShot(
      camera,
      world,
      screenWidth,
      screenHeight
    )
  }
  // Show all bodies
  else if (roll < 0.4 + widePreference * 0.35) {
    camera.mode = "all"
    camera.duration = 6000 + Math.random() * 4000
    setAllShot(camera, world, screenWidth, screenHeight)
  }
  // Center of mass
  else if (roll < 0.6 + widePreference * 0.2) {
    camera.mode = "com"
    camera.duration = 6000 + Math.random() * 4000
    setCOMShot(camera, world, screenWidth, screenHeight)
  }
  // Focus on one body
  else {
    camera.mode = "focus"
    camera.duration = 5000 + Math.random() * 3000
    camera.followTarget = setFocusShot(camera, world)
  }

  camera.lastChange = now
}

/**
 * Convert screen coordinates to world coordinates.
 */
export function screenToWorld(
  camera: CameraState,
  sx: number,
  sy: number,
  screenWidth: number,
  screenHeight: number
): Vec2 {
  return {
    x: (sx - screenWidth / 2) / camera.zoom + camera.x,
    y: (sy - screenHeight / 2) / camera.zoom + camera.y,
  }
}

/**
 * Convert world coordinates to screen coordinates.
 */
export function worldToScreen(
  camera: CameraState,
  wx: number,
  wy: number,
  screenWidth: number,
  screenHeight: number
): Vec2 {
  return {
    x: (wx - camera.x) * camera.zoom + screenWidth / 2,
    y: (wy - camera.y) * camera.zoom + screenHeight / 2,
  }
}
