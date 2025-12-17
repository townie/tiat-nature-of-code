// Blackhole logic - creation, vacuum behavior, state management
// Uses p5.Vector for all vector operations

import type p5 from "p5";
import type { Body, Blackhole, SimulationConfig } from './types';
import { hasNearbyPartner, getCenterOfMass } from './physics';
import { BLACKHOLE_COLOR } from './types';

let blackholeIdCounter = 0;

// Create a new blackhole using p5.Vector
export function createBlackhole(p: p5, posX: number, posY: number, mass: number): Blackhole {
  return {
    id: `blackhole-${++blackholeIdCounter}`,
    pos: p.createVector(posX, posY),
    vel: p.createVector(0, 0),
    mass,
    color: BLACKHOLE_COLOR,
    trail: [],
    active: true,
  };
}

// Update blackhole active state based on body count
export function updateBlackholeState(
  blackhole: Blackhole,
  bodyCount: number,
  config: SimulationConfig
): void {
  if (bodyCount < config.blackholeDeactivateThreshold) {
    blackhole.active = false;
    blackhole.mass = 0;
  } else if (bodyCount >= config.blackholeActivateThreshold) {
    blackhole.active = true;
    blackhole.mass = config.blackholeMaxMass;
  }
}

// Get indices of bodies that should be vacuumed (deleted) by blackhole
export function getBodiesToVacuum(
  bodies: Body[],
  blackhole: Blackhole,
  config: SimulationConfig
): number[] {
  if (!blackhole.active) return [];

  const toDelete: number[] = [];

  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i];
    const dist = body.pos.dist(blackhole.pos);

    // Delete if too close to blackhole
    if (dist < config.blackholeVacuumRadius) {
      toDelete.push(i);
    }
    // Delete if no same-colored partner nearby
    else if (!hasNearbyPartner(body, i, bodies, config.pairProximityThreshold)) {
      toDelete.push(i);
    }
  }

  return toDelete;
}

// Remove bodies at given indices (should be called in reverse order)
export function removeBodesAtIndices(bodies: Body[], indices: number[]): Body[] {
  // Sort indices in descending order to safely splice
  const sortedIndices = [...indices].sort((a, b) => b - a);
  for (const idx of sortedIndices) {
    bodies.splice(idx, 1);
  }
  return bodies;
}

// Toggle blackhole on/off
export function toggleBlackhole(
  p: p5,
  current: Blackhole | null,
  bodies: Body[],
  config: SimulationConfig
): Blackhole | null {
  if (current) {
    // Turn off - remove blackhole
    return null;
  } else {
    // Turn on - create blackhole at center of mass or origin
    const com = bodies.length > 0 ? getCenterOfMass(p, bodies) : p.createVector(0, 0);
    return createBlackhole(p, com.x, com.y, config.blackholeMaxMass);
  }
}

// Check if blackhole should be spawned (based on total spawned count)
export function shouldSpawnBlackhole(
  totalSpawned: number,
  currentBlackhole: Blackhole | null,
  config: SimulationConfig
): boolean {
  return !currentBlackhole && totalSpawned >= config.blackholeSpawnThreshold;
}
