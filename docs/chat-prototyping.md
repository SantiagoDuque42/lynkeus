# Prototyping Lynkeus scenes in chat

Use these conventions when building a Lynkeus prototype as a single-file HTML artifact in Claude chat. They keep prototypes quick to make and mechanical to port into the repo with the `port-prototype` skill.

This file can also be pasted into a claude.ai Project's instructions, so every chat in that Project follows it.

## Format

- One self-contained HTML file. Libraries load from cdnjs or jsDelivr, pinned to an exact version: Three.js at the same major version as the repo's `package.json`, `astronomy-engine` likewise.
- Plain JavaScript (or JSDoc-typed JS). No build step, no frameworks.
- Starts with a header comment:

```html
<!--
  lynkeus-prototype
  id:        solar-system            (kebab-case, becomes the scene id)
  title:     Solar system today
  sources:   astronomy-engine 2.x; planet radii from IAU WG on Cartographic Coordinates 2015
  approx:    circular sky sphere; no light-time correction
  date:      2026-10-19
-->
```

## Code sections

Split the script into these sections, in this order, each opened by a banner comment. They map one-to-one onto engine modules.

| Section | Contents | Ports to |
|---|---|---|
| `// === CONSTANTS ===` | physical constants with sources | `src/core/constants.ts` (only what's new) |
| `// === SIM ===` | pure functions: state at epoch, integrator steps. No `THREE`, no DOM | `src/sim/` or the scene's `sim.ts` |
| `// === RENDER ===` | Three.js objects, materials, shaders, per-frame update | the scene's `index.ts` and `src/render/shaders/` |
| `// === UI ===` | controls, time slider, readouts | the scene's `params` schema |
| `// === BOOT ===` | renderer setup, loop, resize | discarded; the engine provides it |

## Same conventions as the repo

- Units km, s, kg; time as a Julian Date (TDB) internally, UTC only in the UI; simulation positions in ICRF/J2000 equatorial; render with ecliptic north as +Y.
- Positions in float64 in SIM; subtract the camera focus before writing to Three.js objects.
- Mark simplifications with `// APPROX:`.
- No allocation inside the per-frame update.

## What a prototype may skip

Prototypes exist to test an idea. They can skip tests, `dispose()`, scale modes, and accuracy beyond what the idea needs, as long as the header's `approx:` line says so.
