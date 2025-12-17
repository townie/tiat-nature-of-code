import type { Entity, Vec2 } from "../components"

export type Cluster = {
  bodyIndices: number[]
  center: Vec2
}

/**
 * K-means clustering algorithm for bodies.
 * Returns arrays of body indices grouped by cluster.
 */
export function kMeansClustering(
  bodies: Entity[],
  k: number,
  maxIterations: number = 50
): number[][] {
  if (bodies.length < k) {
    // Not enough bodies for k clusters, return all as one
    return [bodies.map((_, i) => i)]
  }

  // Initialize centroids by picking k random bodies
  const centroids: Vec2[] = []
  const usedIndices = new Set<number>()

  while (centroids.length < k) {
    const idx = Math.floor(Math.random() * bodies.length)
    if (!usedIndices.has(idx) && bodies[idx].position) {
      usedIndices.add(idx)
      centroids.push({
        x: bodies[idx].position!.x,
        y: bodies[idx].position!.y,
      })
    }
  }

  let assignments = new Array(bodies.length).fill(0)

  for (let iter = 0; iter < maxIterations; iter++) {
    // Assign each body to nearest centroid
    const newAssignments = bodies.map((body, _i) => {
      if (!body.position) return 0

      let minDist = Infinity
      let closest = 0

      for (let c = 0; c < k; c++) {
        const dx = body.position.x - centroids[c].x
        const dy = body.position.y - centroids[c].y
        const dist = dx * dx + dy * dy // Skip sqrt for comparison
        if (dist < minDist) {
          minDist = dist
          closest = c
        }
      }
      return closest
    })

    // Check for convergence
    let changed = false
    for (let i = 0; i < bodies.length; i++) {
      if (newAssignments[i] !== assignments[i]) {
        changed = true
        break
      }
    }
    assignments = newAssignments

    if (!changed) break

    // Update centroids
    for (let c = 0; c < k; c++) {
      let sumX = 0,
        sumY = 0,
        count = 0
      for (let i = 0; i < bodies.length; i++) {
        if (assignments[i] === c && bodies[i].position) {
          sumX += bodies[i].position!.x
          sumY += bodies[i].position!.y
          count++
        }
      }
      if (count > 0) {
        centroids[c].x = sumX / count
        centroids[c].y = sumY / count
      }
    }
  }

  // Group body indices by cluster
  const clusters: number[][] = []
  for (let c = 0; c < k; c++) {
    const cluster: number[] = []
    for (let i = 0; i < bodies.length; i++) {
      if (assignments[i] === c) {
        cluster.push(i)
      }
    }
    if (cluster.length > 0) {
      clusters.push(cluster)
    }
  }

  return clusters
}
