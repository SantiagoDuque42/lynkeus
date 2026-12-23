# Lynkeus architecture

This document describes the engine that every Lynkeus scene runs on. CLAUDE.md states the rules; this file explains the design behind them.

## Data flow

```
          ┌──────────────┐    Epoch     ┌───────────────┐   state (float64)   ┌────────────────┐
UI time ─▶│ TimeController│────────────▶│ Ephemeris /    │───────────────────▶│ Scene.update()  │
 bar      └──────────────┘              │ Integrator     │                     │  (src/scenes)   │
                                        │  (src/sim)     │                     └───────┬────────┘
                                        └───────────────┘                             │ positions relative
                                                                                      ▼ to floating origin
                                                                              ┌────────────────┐
                                                                              │ src/render      │
                                                                              │ float32 → GPU   │
                                                                              └────────────────┘
```

Time flows one way: the `TimeController` owns the current epoch, the simulation answers "where is everything at this epoch", and the renderer draws the answer. Nothing downstream writes back upstream.

## Time

```ts
// src/core/time.ts
export interface Epoch {
  readonly jd: number;    // integer part of the Julian Date, TDB
  readonly frac: number;  // fraction of a day in [0, 1); JD = jd + frac
}
```

- A split Julian Date keeps sub-millisecond resolution over millennia. A single float64 JD (~2.46e6) only resolves about 40 µs, which is enough for display but accumulates error in long integrations.
- Helpers: `fromUtc(date: Date)`, `toUtc(epoch)`, `addSeconds(epoch, s)`, `diffSeconds(a, b)`, `toJ2000Days(epoch)` (the form astronomy-engine accepts).
- UTC ↔ TDB conversion includes leap seconds (table in `src/core/leap-seconds.ts`) and the TT − TAI = 32.184 s offset. TDB − TT is ignored (< 2 ms) and documented as an `// APPROX:`.
- `TimeController` holds `epoch`, `rate` (sim seconds per wall second, may be negative), and `playing`. It advances by wall-clock delta each frame and exposes `jumpTo(epoch)` and `now()`.

## Reference frames and units

- Simulation frame: ICRF/J2000 equatorial, right-handed, x towards the vernal equinox, z towards the celestial north pole. Units km, km/s.
- Render frame: J2000 ecliptic, rotated so ecliptic north is +Y (Three.js convention), so orbital planes sit near the XZ plane.
- `src/render/frames.ts` owns the conversion: rotate equatorial → ecliptic by the J2000 obliquity (84381.406″, IAU 2006), then map (x, y, z)ecl → (x, z, −y)three.
- Scenes not about the sky (a lab-frame pendulum, a black hole close-up) declare `frame: "local"` and skip astronomical frames, but keep SI units.

## Render precision

Solar-system distances (~10⁹ km) and planet sizes (~10³ km) together exceed float32 precision. The engine handles this in three steps:

1. **Floating origin**: each frame, the camera's focus position (float64) is subtracted from every object's float64 position before casting to float32. Objects near the camera are therefore always near the origin.
2. **Logarithmic depth buffer**: `WebGLRenderer({ logarithmicDepthBuffer: true })` so near and far objects sort correctly in one pass.
3. **Scale modes**: `"true"` draws real sizes and distances; `"readable"` inflates body radii by a per-scene factor and optionally compresses distances logarithmically. The mode is a renderer setting, not something scenes implement themselves.

## Scene contract

```ts
// src/scenes/types.ts
export interface SceneModule {
  id: string;                         // kebab-case, matches folder and route
  title: string;
  frame: "icrf" | "local";
  params: ParamSchema;                // rendered by src/ui as a Tweakpane panel
  defaultEpoch?: Epoch;               // omitted → now
  init(ctx: SceneContext): Promise<void>;
  update(epoch: Epoch, dtSeconds: number): void;  // no allocation
  dispose(): void;
}

export interface SceneContext {
  scene: THREE.Scene;
  camera: CameraRig;                  // focus target, orbit/fly controls, transitions
  renderer: RendererHandle;           // scale mode, floating origin, capabilities (webgpu?)
  time: TimeController;
  ephemeris: EphemerisProvider;
  loadData(path: string): Promise<ArrayBuffer>;   // from public/data
  params: Record<string, unknown>;    // live values from the panel
}
```

`src/scenes/registry.ts` maps ids to lazy imports (`() => import("./solar-system")`) so each scene is its own chunk. The router reads `location.hash`, disposes the current scene, then initializes the next.

## Simulation

- `EphemerisProvider.state(body, epoch): { posKm: Vec3d, velKmS: Vec3d }`. The first implementation wraps astronomy-engine and converts AU to km at the boundary. Later providers can read precomputed Chebyshev tables or SPICE output from `public/data/`.
- Integrators share one interface, `step(state, dtSeconds, accel)`, over flat `Float64Array` buffers (`[x, y, z, vx, vy, vz] × n`). Velocity Verlet is the default; RK4 exists for comparison tests. Long-running scenes use fixed sub-steps inside `update()` so results don't depend on frame rate.
- `Vec3d` is a plain `{ x, y, z }` or a slot in a `Float64Array`, never a `THREE.Vector3`.

## Data

- `tools/` is a uv project. Each script reads raw sources from `tools/data/raw/` (gitignored), writes compact little-endian binary to `public/data/`, and writes a sidecar `<name>.json` describing the layout (fields, types, count, source, generation date).
- Example: `stars-hyg-mag6.bin`, `Float32 × 5` per star (x, y, z in parsecs, apparent magnitude, B−V).
- Test fixtures (Horizons vectors) go to `tests/unit/fixtures/` as JSON.

## Testing strategy

| Layer | Tool | What it proves |
|---|---|---|
| core, sim | Vitest | time conversions round-trip; integrators conserve energy within bounds; two-body period matches Kepler; ephemeris matches Horizons within per-body tolerance |
| scenes | Playwright | each route renders without console errors and the canvas isn't blank; saves a screenshot |
| everything | Code tab preview | a person (or Claude) looks at it |

Visual tests load scenes with `?test=1&epoch=<iso>&frames=<n>`, which fixes the epoch, stops animation and renders exactly n frames, so screenshots are reproducible.
