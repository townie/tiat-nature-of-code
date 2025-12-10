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

### Project Structure

```
src/
├── routes/           # File-based routing
│   ├── +layout.marko # Root layout (PWA shell)
│   ├── +page.marko   # Home page
│   └── _demos/       # Demo simulations
│       ├── 01-n-two-body/   # Two-body gravity simulation
│       └── n-body/          # Multi-body simulations with pan/zoom
└── tags/             # Reusable Marko components
```

### N-Body Simulation Pattern

Demos use p5.js in instance mode with a canvas ref:
```marko
client import p5 from "p5";
<canvas/canvasThing/>
<script>
  new p5((p) => {
    p.setup = () => {
      p.createCanvas(window.innerWidth, window.innerHeight, canvasThing());
    };
  });
</script>
```

Physics loop: Calculate gravitational forces between all body pairs → update velocities → update positions → render trails and bodies.
