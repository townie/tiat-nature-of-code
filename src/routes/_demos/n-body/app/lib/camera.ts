// Camera system - handles viewport, zoom, pan, and cinematic shots
// No p5.js dependency - works with plain data structures

import type { Vec2, Body, Blackhole, CameraState, CameraMode, SimulationConfig } from './types';
import { vecDist, getCenterOfMass } from './physics';

// Create initial camera state
export function createCameraState(width: number, height: number): CameraState {
  const centerX = width / 2;
  const centerY = height / 2;
  return {
    x: centerX,
    y: centerY,
    zoom: 1,
    targetX: centerX,
    targetY: centerY,
    targetZoom: 1,
    mode: 'all',
    paused: false,
    manual: false,
    followTarget: null,
    lastChange: Date.now(),
    duration: 5000,
  };
}

// Convert screen coordinates to world coordinates
export function screenToWorld(
  sx: number,
  sy: number,
  cam: CameraState,
  width: number,
  height: number
): Vec2 {
  const wx = (sx - width / 2) / cam.zoom + cam.x;
  const wy = (sy - height / 2) / cam.zoom + cam.y;
  return { x: wx, y: wy };
}

// Convert world coordinates to screen coordinates
export function worldToScreen(
  wx: number,
  wy: number,
  cam: CameraState,
  width: number,
  height: number
): Vec2 {
  const sx = (wx - cam.x) * cam.zoom + width / 2;
  const sy = (wy - cam.y) * cam.zoom + height / 2;
  return { x: sx, y: sy };
}

// Smoothly interpolate camera position and zoom
export function updateCameraSmooth(
  cam: CameraState,
  panSmoothing: number,
  zoomSmoothing: number
): void {
  cam.x += (cam.targetX - cam.x) * panSmoothing;
  cam.y += (cam.targetY - cam.y) * panSmoothing;
  cam.zoom += (cam.targetZoom - cam.zoom) * zoomSmoothing;
}

// Set camera to show ALL bodies
export function setAllShot(
  cam: CameraState,
  bodies: Body[],
  blackhole: Blackhole | null,
  width: number,
  height: number
): void {
  if (bodies.length === 0 && !blackhole) return;

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const body of bodies) {
    minX = Math.min(minX, body.pos.x);
    maxX = Math.max(maxX, body.pos.x);
    minY = Math.min(minY, body.pos.y);
    maxY = Math.max(maxY, body.pos.y);
  }

  // Include blackhole in bounds
  if (blackhole) {
    minX = Math.min(minX, blackhole.pos.x);
    maxX = Math.max(maxX, blackhole.pos.x);
    minY = Math.min(minY, blackhole.pos.y);
    maxY = Math.max(maxY, blackhole.pos.y);
  }

  const padding = 200;
  minX -= padding;
  maxX += padding;
  minY -= padding;
  maxY += padding;

  cam.targetX = (minX + maxX) / 2;
  cam.targetY = (minY + maxY) / 2;

  const worldWidth = maxX - minX;
  const worldHeight = maxY - minY;
  const zoomX = width / worldWidth;
  const zoomY = height / worldHeight;
  cam.targetZoom = Math.min(zoomX, zoomY, 1.5);
  cam.targetZoom = Math.max(cam.targetZoom, 0.05);
}

// Set camera to focus on ONE random body
export function setFocusShot(cam: CameraState, bodies: Body[]): void {
  if (bodies.length === 0) return;
  const target = bodies[Math.floor(Math.random() * bodies.length)];
  cam.followTarget = target;
  cam.targetX = target.pos.x;
  cam.targetY = target.pos.y;
  cam.targetZoom = 1.5 + Math.random() * 1.0;
}

// Set center of mass shot - zoom to show ~50% of bodies
export function setCOMShot(
  cam: CameraState,
  bodies: Body[],
  width: number,
  height: number
): void {
  if (bodies.length === 0) return;

  const com = getCenterOfMass(bodies);
  cam.targetX = com.x;
  cam.targetY = com.y;

  // Calculate zoom to show approximately 50% of bodies
  const distances = bodies
    .map(body => vecDist(body.pos, com))
    .sort((a, b) => a - b);

  const halfIndex = Math.floor(distances.length * 0.5);
  const radius = distances[halfIndex] || 500;

  const viewRadius = radius + 200;
  const zoomX = (width / 2) / viewRadius;
  const zoomY = (height / 2) / viewRadius;
  cam.targetZoom = Math.min(zoomX, zoomY, 2.0);
  cam.targetZoom = Math.max(cam.targetZoom, 0.1);
}

// Set blackhole shot - show blackhole with ~50% of bodies visible
export function setBlackholeShot(
  cam: CameraState,
  bodies: Body[],
  blackhole: Blackhole | null,
  width: number,
  height: number
): void {
  if (!blackhole) {
    setAllShot(cam, bodies, blackhole, width, height);
    return;
  }

  cam.targetX = blackhole.pos.x;
  cam.targetY = blackhole.pos.y;

  if (bodies.length === 0) {
    cam.targetZoom = 1.0;
    return;
  }

  // Sort bodies by distance from blackhole
  const distances = bodies
    .map(body => vecDist(body.pos, blackhole.pos))
    .sort((a, b) => a - b);

  const halfIndex = Math.floor(distances.length * 0.5);
  const radius = distances[halfIndex] || 500;

  const viewRadius = radius + 200;
  const zoomX = (width / 2) / viewRadius;
  const zoomY = (height / 2) / viewRadius;
  cam.targetZoom = Math.min(zoomX, zoomY, 2.0);
  cam.targetZoom = Math.max(cam.targetZoom, 0.1);
}

// Choose a cinematic camera shot
export function chooseCameraShot(
  cam: CameraState,
  bodies: Body[],
  blackhole: Blackhole | null,
  elapsed: number,
  config: SimulationConfig,
  width: number,
  height: number
): void {
  if (bodies.length === 0) return;

  // Skip if camera is paused or in manual mode
  if (cam.paused || cam.manual) return;

  const now = Date.now();

  // Enforce minimum time between camera changes
  if (now - cam.lastChange < config.minCameraDuration) {
    return;
  }

  // Trend toward wider shots as time goes on
  const widePreference = Math.min(elapsed / config.maxSimulationTime, 0.8);

  // Random choice - 4 simple modes
  const roll = Math.random();

  // Priority: Blackhole when it exists (30% chance)
  if (blackhole && roll < 0.30) {
    cam.mode = 'blackhole';
    cam.duration = 6000 + Math.random() * 4000;
    setBlackholeShot(cam, bodies, blackhole, width, height);
  }
  // Show all bodies (increases with time)
  else if (roll < 0.30 + widePreference * 0.4) {
    cam.mode = 'all';
    cam.duration = 6000 + Math.random() * 4000;
    setAllShot(cam, bodies, blackhole, width, height);
  }
  // Center of mass with 50% visible
  else if (roll < 0.60 + widePreference * 0.2) {
    cam.mode = 'com';
    cam.duration = 6000 + Math.random() * 4000;
    setCOMShot(cam, bodies, width, height);
  }
  // Focus on one body
  else {
    cam.mode = 'focus';
    cam.duration = 5000 + Math.random() * 3000;
    setFocusShot(cam, bodies);
  }

  cam.lastChange = now;
}

// Update camera for dynamic modes (called each frame)
export function updateFollowCamera(
  cam: CameraState,
  bodies: Body[],
  blackhole: Blackhole | null
): void {
  // Focus mode - follow the target body
  if (cam.followTarget && cam.mode === 'focus') {
    // Check if follow target still exists
    const exists = bodies.some(b => b.id === cam.followTarget?.id);
    if (exists && cam.followTarget) {
      cam.targetX = cam.followTarget.pos.x;
      cam.targetY = cam.followTarget.pos.y;
    } else {
      cam.followTarget = null;
    }
  }
  // COM mode - track center of mass
  else if (cam.mode === 'com' && bodies.length > 0) {
    const com = getCenterOfMass(bodies);
    cam.targetX = com.x;
    cam.targetY = com.y;
  }
  // Blackhole mode - track blackhole position
  else if (cam.mode === 'blackhole' && blackhole) {
    cam.targetX = blackhole.pos.x;
    cam.targetY = blackhole.pos.y;
  }
}

// Set camera mode manually
export function setCameraMode(
  cam: CameraState,
  mode: CameraMode | null,
  bodies: Body[],
  blackhole: Blackhole | null,
  width: number,
  height: number
): void {
  if (mode === null) {
    // Return to auto mode
    cam.manual = false;
    return;
  }

  cam.manual = true;
  cam.mode = mode;
  cam.lastChange = Date.now();

  // Trigger the appropriate shot setter
  switch (mode) {
    case 'all':
      setAllShot(cam, bodies, blackhole, width, height);
      break;
    case 'focus':
      setFocusShot(cam, bodies);
      break;
    case 'com':
      setCOMShot(cam, bodies, width, height);
      break;
    case 'blackhole':
      setBlackholeShot(cam, bodies, blackhole, width, height);
      break;
  }
}

// Toggle camera pause
export function toggleCameraPause(cam: CameraState): void {
  cam.paused = !cam.paused;
}

// Handle zoom at a specific point (for mouse wheel)
export function zoomAtPoint(
  cam: CameraState,
  mouseX: number,
  mouseY: number,
  delta: number,
  width: number,
  height: number
): void {
  // Get world position under mouse before zoom
  const worldBefore = screenToWorld(mouseX, mouseY, cam, width, height);

  // Adjust zoom
  const zoomFactor = 0.1;
  if (delta > 0) {
    cam.zoom *= (1 - zoomFactor);
  } else {
    cam.zoom *= (1 + zoomFactor);
  }

  // Clamp zoom
  cam.zoom = Math.max(0.01, Math.min(10, cam.zoom));

  // Get world position under mouse after zoom
  const worldAfter = screenToWorld(mouseX, mouseY, cam, width, height);

  // Adjust camera to keep mouse point stationary
  cam.x += worldBefore.x - worldAfter.x;
  cam.y += worldBefore.y - worldAfter.y;

  // Also update targets to prevent camera from drifting back
  cam.targetX = cam.x;
  cam.targetY = cam.y;
  cam.targetZoom = cam.zoom;
}
