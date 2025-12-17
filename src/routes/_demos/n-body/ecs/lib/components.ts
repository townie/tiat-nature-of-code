import { World } from "miniplex"

export type Vec2 = { x: number; y: number }

export type Entity = {
  // Core physics
  position?: Vec2
  velocity?: Vec2
  mass?: number

  // Rendering
  color?: [number, number, number]
  trail?: Vec2[]

  // Tags
  isBlackhole?: boolean
  isActive?: boolean // Blackhole active state

  // Computed (cached per frame)
  acceleration?: Vec2
}

export type NBodyWorld = World<Entity>

export const createWorld = (): NBodyWorld => new World<Entity>()
