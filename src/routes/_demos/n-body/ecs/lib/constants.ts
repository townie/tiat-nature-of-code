// Physics constants
export const G = 500 // Gravitational constant
export const DT = 0.1 // Time step
export const MAX_TRAIL_LENGTH = 500
export const MIN_FORCE_DISTANCE = 20 // Prevent extreme forces at close range

// Blackhole thresholds
export const BLACKHOLE_SPAWN_THRESHOLD = 10
export const BLACKHOLE_DEACTIVATE_THRESHOLD = 5
export const BLACKHOLE_ACTIVATE_THRESHOLD = 100
export const BLACKHOLE_MAX_MASS = 10000
export const BLACKHOLE_VACUUM_RADIUS = 100

// Pair spawning
export const PAIR_PROXIMITY_THRESHOLD = 1000
export const PAIR_MASS_MIN = 10
export const PAIR_MASS_MAX = 90

// Boundaries
export const ESCAPE_RADIUS = 1000000

// Camera
export const PAN_SMOOTHING = 0.03
export const ZOOM_SMOOTHING = 0.02
export const MIN_CAMERA_DURATION = 5000
export const MAX_SIMULATION_TIME = 2 * 60 * 1000

// Minimap
export const MINIMAP_SIZE = 150
export const MINIMAP_MARGIN = 20

// Color palette
export const COLORS: [number, number, number][] = [
  [100, 150, 255], // blue
  [255, 150, 100], // orange
  [100, 255, 150], // green
  [255, 100, 200], // pink
  [255, 255, 100], // yellow
  [150, 100, 255], // purple
  [100, 255, 255], // cyan
]
