// Physics engine using p5.Vector for all vector operations
import type p5 from "p5";
import type { Body, Blackhole } from './types';

let bodyIdCounter = 0;

// Create a new body using p5.Vector
export function createBody(
  p: p5,
  x: number,
  y: number,
  vx: number,
  vy: number,
  mass: number,
  color: [number, number, number]
): Body {
  return {
    id: `body-${++bodyIdCounter}`,
    pos: p.createVector(x, y),
    vel: p.createVector(vx, vy),
    mass,
    color,
    trail: [],
  };
}

// Calculate gravitational accelerations between all body pairs
export function calculateAccelerations(p: p5, bodies: Body[], G: number): p5.Vector[] {
  const accelerations: p5.Vector[] = bodies.map(() => p.createVector(0, 0));

  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const bodyA = bodies[i];
      const bodyB = bodies[j];

      // Vector from A to B: rVec = bodyB.pos - bodyA.pos
      const rVec = bodyB.pos.copy().sub(bodyA.pos);
      let rMag = rVec.mag();

      // Prevent extreme forces at close range
      if (rMag < 20) rMag = 20;

      // Force magnitude: F = G * m1 * m2 / r^2
      const forceMag = (G * bodyA.mass * bodyB.mass) / (rMag * rMag);

      // Force direction (unit vector from A to B)
      const forceDir = rVec.copy().normalize();

      // Acceleration on A (toward B): a = F / m
      const accA = forceDir.copy().mult(forceMag / bodyA.mass);
      accelerations[i].add(accA);

      // Acceleration on B (toward A): equal and opposite
      const accB = forceDir.copy().mult(-forceMag / bodyB.mass);
      accelerations[j].add(accB);
    }
  }

  return accelerations;
}

// Apply blackhole gravity to bodies and calculate blackhole's own acceleration
export function applyBlackholeGravity(
  p: p5,
  bodies: Body[],
  accelerations: p5.Vector[],
  blackhole: Blackhole,
  G: number
): p5.Vector {
  const bhAcc = p.createVector(0, 0);

  if (blackhole.mass <= 0) return bhAcc;

  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i];
    // rVec = blackhole.pos - body.pos
    const rVec = blackhole.pos.copy().sub(body.pos);
    let rMag = rVec.mag();
    if (rMag < 20) rMag = 20;

    const forceMag = (G * body.mass * blackhole.mass) / (rMag * rMag);
    const forceDir = rVec.copy().normalize();

    // Bodies are pulled toward blackhole
    const acc = forceDir.copy().mult(forceMag / body.mass);
    accelerations[i].add(acc);

    // Blackhole is pulled toward bodies (Newton's 3rd law)
    const bhAccPart = forceDir.copy().mult(-forceMag / blackhole.mass);
    bhAcc.add(bhAccPart);
  }

  return bhAcc;
}

// Update body positions and velocities using Euler integration
export function updateBodies(
  p: p5,
  bodies: Body[],
  accelerations: p5.Vector[],
  dt: number,
  maxTrailLength: number
): void {
  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i];
    const acc = accelerations[i];

    // Update velocity: vel += acc * dt
    body.vel.add(acc.copy().mult(dt));

    // Update position: pos += vel * dt
    body.pos.add(body.vel.copy().mult(dt));

    // Store trail position (copy to avoid aliasing)
    body.trail.push(body.pos.copy());
    if (body.trail.length > maxTrailLength) {
      body.trail.shift();
    }
  }
}

// Update blackhole position and velocity
export function updateBlackhole(
  p: p5,
  blackhole: Blackhole,
  acc: p5.Vector,
  dt: number,
  maxTrailLength: number
): void {
  if (blackhole.mass <= 0) return;

  // Update velocity: vel += acc * dt
  blackhole.vel.add(acc.copy().mult(dt));

  // Update position: pos += vel * dt
  blackhole.pos.add(blackhole.vel.copy().mult(dt));

  // Store trail position (copy to avoid aliasing)
  blackhole.trail.push(blackhole.pos.copy());
  if (blackhole.trail.length > maxTrailLength) {
    blackhole.trail.shift();
  }
}

// Check if a body has a same-colored partner within range
export function hasNearbyPartner(
  body: Body,
  bodyIndex: number,
  bodies: Body[],
  threshold: number
): boolean {
  for (let i = 0; i < bodies.length; i++) {
    if (i === bodyIndex) continue;
    const other = bodies[i];

    // Check if same color
    if (
      body.color[0] === other.color[0] &&
      body.color[1] === other.color[1] &&
      body.color[2] === other.color[2]
    ) {
      const dist = body.pos.dist(other.pos);
      if (dist <= threshold) {
        return true;
      }
    }
  }
  return false;
}

// Check for escaped bodies and partition into escaped/remaining
export function checkEscaped(
  p: p5,
  bodies: Body[],
  centerX: number,
  centerY: number,
  radius: number,
  pairProximityThreshold: number
): { escaped: Body[]; remaining: Body[]; successes: number; failures: number } {
  const escaped: Body[] = [];
  const remaining: Body[] = [];
  let successes = 0;
  let failures = 0;

  const center = p.createVector(centerX, centerY);

  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i];
    const dist = body.pos.dist(center);

    if (dist > radius) {
      escaped.push(body);
      // Check if had partner before escaping
      if (hasNearbyPartner(body, i, bodies, pairProximityThreshold)) {
        successes++;
      } else {
        failures++;
      }
    } else {
      remaining.push(body);
    }
  }

  return { escaped, remaining, successes, failures };
}

// Get center of mass of all bodies
export function getCenterOfMass(p: p5, bodies: Body[]): p5.Vector {
  if (bodies.length === 0) return p.createVector(0, 0);

  let totalMass = 0;
  let comX = 0;
  let comY = 0;

  for (const body of bodies) {
    totalMass += body.mass;
    comX += body.mass * body.pos.x;
    comY += body.mass * body.pos.y;
  }

  return p.createVector(comX / totalMass, comY / totalMass);
}

// Spawn a pair of bodies with matching colors
export function spawnBodyPair(
  p: p5,
  centerX: number,
  centerY: number,
  colorIndex: number,
  colors: [number, number, number][]
): [Body, Body] {
  // Random distance between the pair (30-150 pixels)
  const distance = 30 + Math.random() * 120;
  const angle = Math.random() * Math.PI * 2;

  // Position offset for each body
  const offsetX = Math.cos(angle) * distance / 2;
  const offsetY = Math.sin(angle) * distance / 2;

  // Random masses
  const mass1 = 10 + Math.random() * 40;
  const mass2 = 10 + Math.random() * 40;

  // Small random velocities
  const vx1 = (Math.random() - 0.5) * 2;
  const vy1 = (Math.random() - 0.5) * 2;
  const vx2 = (Math.random() - 0.5) * 2;
  const vy2 = (Math.random() - 0.5) * 2;

  // Both bodies share the same color
  const pairColor = colors[colorIndex % colors.length];

  const body1 = createBody(
    p,
    centerX - offsetX,
    centerY - offsetY,
    vx1,
    vy1,
    mass1,
    pairColor
  );

  const body2 = createBody(
    p,
    centerX + offsetX,
    centerY + offsetY,
    vx2,
    vy2,
    mass2,
    pairColor
  );

  return [body1, body2];
}

// Get world bounds encompassing all bodies and trails
export function getWorldBounds(
  bodies: Body[],
  blackhole: Blackhole | null,
  defaultWidth: number,
  defaultHeight: number
): { minX: number; maxX: number; minY: number; maxY: number } {
  if (bodies.length === 0 && !blackhole) {
    return { minX: 0, maxX: defaultWidth, minY: 0, maxY: defaultHeight };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const body of bodies) {
    minX = Math.min(minX, body.pos.x);
    maxX = Math.max(maxX, body.pos.x);
    minY = Math.min(minY, body.pos.y);
    maxY = Math.max(maxY, body.pos.y);

    // Include trails
    for (const pt of body.trail) {
      minX = Math.min(minX, pt.x);
      maxX = Math.max(maxX, pt.x);
      minY = Math.min(minY, pt.y);
      maxY = Math.max(maxY, pt.y);
    }
  }

  // Include blackhole
  if (blackhole) {
    minX = Math.min(minX, blackhole.pos.x);
    maxX = Math.max(maxX, blackhole.pos.x);
    minY = Math.min(minY, blackhole.pos.y);
    maxY = Math.max(maxY, blackhole.pos.y);
  }

  // Add padding
  const padding = 100;
  return {
    minX: minX - padding,
    maxX: maxX + padding,
    minY: minY - padding,
    maxY: maxY + padding,
  };
}
