# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
bun run dev       # Start development server with hot reload
bun run build     # Build production Node.js server
bun run preview   # Run production server locally
bun run start     # Run built production server (node --enable-source-maps ./dist/index.mjs)
```

Use `bun install` for dependencies (not npm/yarn/pnpm).

## Main Development Focus

**Primary file**: `src/routes/_demos/n-body/app/+page.marko`

This is the main n-body gravitational simulation with:
- Pan/zoom camera system (scroll to zoom, right-drag to pan)
- Click to add bodies with random mass/velocity
- Minimap showing full simulation bounds with viewport indicator
- Trail rendering for body paths
- Center of mass indicator

## Architecture

This is a **Marko 6** application using **@marko/run** for file-based routing and **p5.js** for canvas-based physics simulations.

### Key Patterns

**File-based Routing**: Pages live in `src/routes/` with `+page.marko` files. Directory structure maps to URL paths. Directories prefixed with `_` (like `_demos/`) create nested route groups.

**Marko 6 Syntax**:
- `<let/varName=value>` - reactive state declaration
- `<const/varName=value>` - constant declaration
- `<canvas/refName/>` - element ref that returns the DOM element via `refName()`
- `client import x from "y"` - client-only imports (for browser APIs like p5)
- `$signal` - AbortController signal for cleanup

**Layout System**: `+layout.marko` wraps all pages. Current layout is a PWA shell with service worker registration.

**Custom Tags**: Reusable components in `src/tags/`. Auto-discovered by Marko (e.g., `<mouse-mask/>` uses `src/tags/mouse-mask.marko`).

### N-Body Simulation Architecture (n-body/app)

Uses p5.js in instance mode with camera transforms:

```javascript
// Coordinate systems
screenToWorld(sx, sy)  // Convert screen → world coords
worldToScreen(wx, wy)  // Convert world → screen coords

// Camera state
zoom, camX, camY       // Viewport transform parameters

// Physics loop (in p.draw)
1. Calculate gravitational forces: F = G * m1 * m2 / r²
2. Update velocities: vel += acceleration * dt
3. Update positions: pos += vel * dt
4. Render trails, bodies, velocity vectors, minimap
```

Body structure: `{ pos: Vector, vel: Vector, mass: number, color: [r,g,b], trail: Vector[] }`
- for marko project remember https://markojs.com/llms.txt