import type p5 from "p5"
import type { NBodyWorld, Vec2 } from "./components"
import type { CameraState } from "./camera"
import { BLACKHOLE_VACUUM_RADIUS, MINIMAP_SIZE, MINIMAP_MARGIN } from "./constants"

/**
 * Get bounding box of all bodies (for minimap).
 */
function getWorldBounds(world: NBodyWorld): {
  minX: number
  maxX: number
  minY: number
  maxY: number
} {
  const bodies = world.with("position", "trail")
  const bodyList = [...bodies]

  if (bodyList.length === 0) {
    return { minX: 0, maxX: 800, minY: 0, maxY: 600 }
  }

  let minX = Infinity,
    maxX = -Infinity
  let minY = Infinity,
    maxY = -Infinity

  for (const body of bodyList) {
    minX = Math.min(minX, body.position!.x)
    maxX = Math.max(maxX, body.position!.x)
    minY = Math.min(minY, body.position!.y)
    maxY = Math.max(maxY, body.position!.y)

    // Include trails
    for (const pt of body.trail!) {
      minX = Math.min(minX, pt.x)
      maxX = Math.max(maxX, pt.x)
      minY = Math.min(minY, pt.y)
      maxY = Math.max(maxY, pt.y)
    }
  }

  const padding = 100
  return {
    minX: minX - padding,
    maxX: maxX + padding,
    minY: minY - padding,
    maxY: maxY + padding,
  }
}

/**
 * Draw all trails.
 */
export function drawTrails(p: p5, world: NBodyWorld, zoom: number): void {
  const bodies = world.with("position", "trail", "color")

  p.noFill()
  p.strokeWeight(1 / zoom)

  for (const body of bodies) {
    if (body.isBlackhole) continue
    p.stroke(body.color![0], body.color![1], body.color![2], 150)
    p.beginShape()
    for (const pt of body.trail!) {
      p.vertex(pt.x, pt.y)
    }
    p.endShape()
  }
}

/**
 * Draw blackhole trail.
 */
export function drawBlackholeTrail(p: p5, world: NBodyWorld, zoom: number): void {
  const blackhole = world.with("isBlackhole", "trail").first
  if (!blackhole || blackhole.trail!.length === 0) return

  p.strokeWeight(3 / zoom)
  p.stroke(80, 0, 120, 200)
  p.noFill()
  p.beginShape()
  for (const pt of blackhole.trail!) {
    p.vertex(pt.x, pt.y)
  }
  p.endShape()
  p.strokeWeight(1 / zoom)
}

/**
 * Draw center of mass indicator.
 */
export function drawCenterOfMass(p: p5, world: NBodyWorld, zoom: number): void {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)

  if (regularBodies.length === 0) return

  let totalMass = 0,
    comX = 0,
    comY = 0
  for (const body of regularBodies) {
    totalMass += body.mass!
    comX += body.mass! * body.position!.x
    comY += body.mass! * body.position!.y
  }
  comX /= totalMass
  comY /= totalMass

  p.fill(100, 100, 100)
  p.noStroke()
  p.circle(comX, comY, 8 / zoom)
}

/**
 * Draw blackhole.
 */
export function drawBlackhole(p: p5, world: NBodyWorld, zoom: number): void {
  const blackhole = world.with("isBlackhole", "position", "isActive").first
  if (!blackhole) return

  // Draw vacuum radius (danger zone)
  if (blackhole.isActive) {
    p.noFill()
    p.stroke(255, 0, 0, 80)
    p.strokeWeight(2 / zoom)
    p.circle(
      blackhole.position!.x,
      blackhole.position!.y,
      BLACKHOLE_VACUUM_RADIUS * 2
    )
  }

  // Draw event horizon (black center)
  p.fill(0, 0, 0)
  p.stroke(blackhole.isActive ? 255 : 50, 0, blackhole.isActive ? 255 : 50)
  p.strokeWeight(3 / zoom)
  const bhSize = blackhole.isActive ? 80 : 40
  p.circle(blackhole.position!.x, blackhole.position!.y, bhSize)

  // Draw gravitational distortion rings
  if (blackhole.isActive) {
    p.noFill()
    p.stroke(150, 0, 255, 100)
    p.strokeWeight(1 / zoom)
    for (let r = 100; r <= 400; r += 100) {
      p.circle(blackhole.position!.x, blackhole.position!.y, r * 2)
    }
  }
}

/**
 * Draw all bodies.
 */
export function drawBodies(p: p5, world: NBodyWorld): void {
  const bodies = world.with("position", "mass", "color")

  p.noStroke()
  for (const body of bodies) {
    if (body.isBlackhole) continue
    p.fill(body.color![0], body.color![1], body.color![2])
    p.circle(body.position!.x, body.position!.y, Math.sqrt(body.mass!) * 5)
  }
}

/**
 * Draw velocity vectors.
 */
export function drawVelocityVectors(
  p: p5,
  world: NBodyWorld,
  zoom: number
): void {
  const bodies = world.with("position", "velocity")

  p.stroke(100, 255, 100, 150)
  p.strokeWeight(2 / zoom)
  const velScale = 5

  for (const body of bodies) {
    if (body.isBlackhole) continue
    p.line(
      body.position!.x,
      body.position!.y,
      body.position!.x + body.velocity!.x * velScale,
      body.position!.y + body.velocity!.y * velScale
    )
  }
}

/**
 * Draw minimap.
 */
export function drawMinimap(
  p: p5,
  world: NBodyWorld,
  camera: CameraState,
  screenWidth: number,
  screenHeight: number
): void {
  const bounds = getWorldBounds(world)
  const worldWidth = bounds.maxX - bounds.minX
  const worldHeight = bounds.maxY - bounds.minY

  const mmX = screenWidth - MINIMAP_SIZE - MINIMAP_MARGIN
  const mmY = screenHeight - MINIMAP_SIZE - MINIMAP_MARGIN

  // Background
  p.fill(0, 0, 0, 200)
  p.stroke(100)
  p.strokeWeight(1)
  p.rect(mmX, mmY, MINIMAP_SIZE, MINIMAP_SIZE)

  // Scale factor
  const scaleX = MINIMAP_SIZE / worldWidth
  const scaleY = MINIMAP_SIZE / worldHeight
  const scale = Math.min(scaleX, scaleY)

  const offsetX = mmX + (MINIMAP_SIZE - worldWidth * scale) / 2
  const offsetY = mmY + (MINIMAP_SIZE - worldHeight * scale) / 2

  // Draw trails on minimap
  const bodies = world.with("position", "trail", "color")
  p.noFill()
  p.strokeWeight(0.5)
  for (const body of bodies) {
    p.stroke(body.color![0], body.color![1], body.color![2], 100)
    p.beginShape()
    for (const pt of body.trail!) {
      const mx = offsetX + (pt.x - bounds.minX) * scale
      const my = offsetY + (pt.y - bounds.minY) * scale
      p.vertex(mx, my)
    }
    p.endShape()
  }

  // Draw bodies on minimap
  p.noStroke()
  for (const body of bodies) {
    const mx = offsetX + (body.position!.x - bounds.minX) * scale
    const my = offsetY + (body.position!.y - bounds.minY) * scale
    p.fill(body.color![0], body.color![1], body.color![2])
    p.circle(mx, my, Math.max(3, Math.sqrt(body.mass!) * scale * 2))
  }

  // Draw viewport rectangle
  const viewLeft = {
    x: (0 - screenWidth / 2) / camera.zoom + camera.x,
    y: (0 - screenHeight / 2) / camera.zoom + camera.y,
  }
  const viewRight = {
    x: (screenWidth - screenWidth / 2) / camera.zoom + camera.x,
    y: (screenHeight - screenHeight / 2) / camera.zoom + camera.y,
  }

  const vx1 = offsetX + (viewLeft.x - bounds.minX) * scale
  const vy1 = offsetY + (viewLeft.y - bounds.minY) * scale
  const vx2 = offsetX + (viewRight.x - bounds.minX) * scale
  const vy2 = offsetY + (viewRight.y - bounds.minY) * scale

  p.noFill()
  p.stroke(255, 255, 255, 150)
  p.strokeWeight(1)
  p.rect(vx1, vy1, vx2 - vx1, vy2 - vy1)
}

/**
 * Draw UI overlay (stats and controls).
 */
export function drawUI(
  p: p5,
  world: NBodyWorld,
  camera: CameraState,
  stats: {
    totalSpawned: number
    escapedSuccess: number
    escapedFailed: number
    displayBodiesUI: boolean
  }
): void {
  const bodies = world.with("position", "mass")
  const regularBodies = [...bodies].filter((b) => !b.isBlackhole)
  const blackhole = world.with("isBlackhole", "isActive").first

  p.fill(255)
  p.noStroke()
  p.textSize(12)
  p.text(`Bodies: ${regularBodies.length}`, 10, 20)
  p.text(`Zoom: ${(camera.zoom * 100).toFixed(0)}%`, 10, 35)
  p.text(`Total spawned: ${stats.totalSpawned}`, 10, 50)

  // Escaped tracker
  p.fill(100, 255, 100)
  p.text(`${stats.escapedSuccess}`, 150, 20)
  p.fill(255)
  p.text(`-`, 150 + p.textWidth(`${stats.escapedSuccess}`) + 3, 20)
  p.fill(255, 100, 100)
  p.text(
    `${stats.escapedFailed}`,
    150 + p.textWidth(`${stats.escapedSuccess}-`) + 6,
    20
  )
  p.fill(150)
  p.text(
    `escaped`,
    150 + p.textWidth(`${stats.escapedSuccess}-${stats.escapedFailed}`) + 12,
    20
  )

  // Blackhole status
  if (blackhole) {
    p.fill(blackhole.isActive ? [255, 0, 255] : [100, 100, 100])
    p.text(
      `Blackhole: ${blackhole.isActive ? "ACTIVE" : "dormant"} (B to toggle)`,
      10,
      65
    )
  } else {
    p.fill(60)
    p.text(`Blackhole: OFF (B to toggle)`, 10, 65)
  }

  // Camera controls info
  const modeLabel = camera.manualMode
    ? camera.manualMode.toUpperCase()
    : "AUTO"
  const pauseLabel = camera.paused ? " [PAUSED]" : ""
  p.fill(camera.paused ? [255, 200, 0] : [100, 255, 100])
  p.text(`Camera: ${camera.mode} (${modeLabel})${pauseLabel}`, 10, 80)

  p.fill(255)
  p.text(`Space: pause/play | 1-5: select mode | 0/A: auto`, 10, 95)

  p.textSize(10)
  p.fill(150)
  p.text(`1:all  2:focus  3:com  4:blackhole  5:cluster`, 10, 115)
  p.textSize(12)

  p.fill(255)
  p.text(
    `Left-click: add body | Right-drag: pan | Scroll: zoom | L: toggle list`,
    10,
    135
  )

  // Body list
  if (stats.displayBodiesUI) {
    const lineHeight = 15
    const startY = 160
    const colWidth = 180
    const maxRowsPerCol = Math.floor((p.height - startY - 20) / lineHeight)

    let i = 0
    for (const body of regularBodies) {
      const col = Math.floor(i / maxRowsPerCol)
      const row = i % maxRowsPerCol
      const x = 10 + col * colWidth
      const y = startY + row * lineHeight

      p.fill(body.color![0], body.color![1], body.color![2])
      p.text(`Body ${i + 1}: mass = ${body.mass!.toFixed(1)}`, x, y)
      i++
    }
  }
}
