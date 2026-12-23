# Lynkeus

Lynkeus is a browser application for interactive visualizations of celestial objects and physical phenomena: the solar system at any date, n-body dynamics, black holes, satellites, galaxies. Named after the Argonaut whose sight reached further than anyone's.

Visualizations are prototyped as single-file HTML in Claude chat, then ported into this repo as scenes on a shared engine. Correctness matters as much as looks: when a scene claims to be accurate, it must be tested against a reference.

## Stack

- TypeScript (strict), Vite, pnpm
- Three.js (vanilla, no React). WebGL2 by default; WebGPU only as an opt-in per scene with a WebGL fallback
- `astronomy-engine` for ephemerides, Tweakpane for parameter panels
- Biome for lint and format, Vitest for unit tests, Playwright for rendered-frame smoke tests
- Python via uv in `tools/` for offline data preparation only. Nothing in the browser depends on Python at runtime

Development happens on native Windows 10. Shell commands run in Git Bash: use forward slashes and POSIX syntax.

## Commands

```bash
pnpm dev              # Vite dev server on port 5173 (the Code tab preview uses .claude/launch.json)
pnpm typecheck        # tsc --noEmit
pnpm lint             # biome check
pnpm test             # vitest run (core math and physics)
pnpm test:visual      # playwright smoke tests, screenshots in test-results/
pnpm build            # production build
uv run --project tools python tools/<script>.py   # data scripts
```

## Layout

```
src/core/     time scales, reference frames, units, constants. Pure TS
src/sim/      integrators, ephemeris providers, n-body. Pure TS
src/render/   renderer setup, floating origin, camera rig, shared shaders
src/scenes/   one folder per visualization, registered in src/scenes/registry.ts
src/ui/       time bar, parameter panels, scene picker, debug overlay
tools/        Python data scripts (uv project); outputs go to public/data/
public/data/  generated binary data loaded at runtime
prototypes/   single-file HTML prototypes copied from chat; never edited after copying
tests/        vitest unit tests (tests/unit) and playwright tests (tests/visual)
docs/         architecture.md (engine design), chat-prototyping.md (prototype conventions)
```

See `docs/architecture.md` for the scene contract, the time and frame model, and the render precision strategy. Read it before changing anything in `src/core`, `src/sim` or `src/render`.

## Architecture rules

1. `src/core` and `src/sim` never import `three`, DOM APIs or anything from `src/render`, `src/ui` or `src/scenes`. They are pure functions over plain data and must run under Vitest in Node.
2. Simulation state is computed in float64. Conversion to float32 happens only in `src/render`, after subtracting the floating origin.
3. Rendering reads simulation state; it never writes it. A scene's `update()` asks the sim for state at an epoch and moves objects to match.
4. Scenes depend on the engine, never on each other. Shared code moves into `src/render` or `src/sim`.
5. Every scene implements `dispose()` and releases its geometries, materials, textures and listeners. Switching scenes must not leak GPU memory.
6. No allocation in per-frame code paths (`update`, render loop): reuse vectors and buffers.

## Conventions

- **Units**: SI-based internally: km, s, kg. Convert at the boundary of any library or dataset that uses other units (astronomy-engine returns AU). Name variables with units when ambiguous: `distanceKm`, `periodS`.
- **Time**: one internal scale, TDB (treated as equal to TT; the difference is under 2 ms). Represented as `Epoch` (split Julian Date, see architecture.md). UTC appears only in the UI and at input boundaries.
- **Frames**: simulation positions are in ICRF/J2000 equatorial, right-handed. The render frame is J2000 ecliptic with ecliptic north as +Y. The single conversion lives in `src/render/frames.ts`.
- **Constants**: defined once in `src/core/constants.ts` with a comment naming the source (IAU 2015, DE440 GM values, CODATA). No magic numbers in scenes.
- **Approximations**: mark any simplification with a `// APPROX:` comment saying what was simplified and the expected error.
- **Naming**: files kebab-case, types PascalCase, scene ids kebab-case and identical to their folder and route (`#solar-system`).

## Verification

Before saying a task is done:

1. `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
2. For changes to a scene or to `src/render`: open the scene in the preview and look at it. For a new scene, `pnpm test:visual` passes and its screenshot shows what was intended.
3. For physics or ephemeris changes: a unit test covers the change. Integrators get an energy or period test; ephemeris code gets a comparison against JPL Horizons fixtures in `tests/unit/fixtures/` with a stated tolerance.

If a check cannot be run, say so and why. Never weaken a tolerance to make a test pass without explaining the reason in the test.

## Workflow

- Use plan mode before changing `src/core`, `src/sim` or `src/render`, or anything touching more than one scene.
- One feature per branch; commit messages follow Conventional Commits (`feat(solar-system): …`, `fix(sim): …`).
- New scene: use the `new-scene` skill. Porting a chat prototype: use the `port-prototype` skill.
- Ask before adding a runtime dependency. Dev dependencies for tooling are fine.
- Keep this file under 200 lines; topic-specific rules live in `.claude/rules/`.
