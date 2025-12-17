// Shared types for the n-body simulation
import type p5 from "p5";

export interface Body {
  id: string;
  pos: p5.Vector;
  vel: p5.Vector;
  mass: number;
  color: [number, number, number];
  trail: p5.Vector[];
}

export interface Blackhole {
  id: string;
  pos: p5.Vector;
  vel: p5.Vector;
  mass: number;
  color: [number, number, number];
  trail: p5.Vector[];
  active: boolean;
}

export interface SimulationState {
  bodies: Body[];
  blackhole: Blackhole | null;
  totalSpawned: number;
  escapedSuccess: number;
  escapedFailed: number;
}

export type CameraMode = 'all' | 'focus' | 'com' | 'blackhole';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  mode: CameraMode;
  paused: boolean;
  manual: boolean;
  followTarget: Body | null;
  lastChange: number;
  duration: number;
}

export interface SimulationConfig {
  G: number;
  dt: number;
  maxTrailLength: number;
  escapeRadius: number;
  blackholeSpawnThreshold: number;
  blackholeDeactivateThreshold: number;
  blackholeActivateThreshold: number;
  blackholeMaxMass: number;
  blackholeVacuumRadius: number;
  pairProximityThreshold: number;
  minCameraDuration: number;
  maxSimulationTime: number;
  panSmoothing: number;
  zoomSmoothing: number;
}

export const DEFAULT_CONFIG: SimulationConfig = {
  G: 500,
  dt: 0.1,
  maxTrailLength: 500,
  escapeRadius: 10000,
  blackholeSpawnThreshold: 10,
  blackholeDeactivateThreshold: 5,
  blackholeActivateThreshold: 100,
  blackholeMaxMass: 10000,
  blackholeVacuumRadius: 100,
  pairProximityThreshold: 1000,
  minCameraDuration: 5000,
  maxSimulationTime: 2 * 60 * 1000,
  panSmoothing: 0.03,
  zoomSmoothing: 0.02,
};

// Color palette for body pairs
export const BODY_COLORS: [number, number, number][] = [
  [100, 150, 255],  // blue
  [255, 150, 100],  // orange
  [100, 255, 150],  // green
  [255, 100, 200],  // pink
  [255, 255, 100],  // yellow
  [150, 100, 255],  // purple
  [100, 255, 255],  // cyan
];

export const BLACKHOLE_COLOR: [number, number, number] = [20, 0, 40];
