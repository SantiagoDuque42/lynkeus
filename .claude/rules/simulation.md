---
paths:
  - "src/core/**/*.ts"
  - "src/sim/**/*.ts"
  - "tests/unit/**/*.ts"
---

# Simulation and core code

- Pure TypeScript. No imports from `three`, the DOM, `src/render`, `src/ui` or `src/scenes`. Code here must run in Node under Vitest.
- All positions, velocities and times are float64 (`number` or `Float64Array`). Never `Float32Array` here.
- Units km, s, kg and frame ICRF/J2000 equatorial unless a function's name says otherwise (`toEclipticKm`, `positionAu`).
- Hot loops work on flat `Float64Array` buffers and preallocated scratch vectors; no object allocation per step.
- Every public function gets a unit test. Numeric tests state their tolerance and where it comes from, for example "astronomy-engine's documented accuracy is ±1 arcminute".
- Integrator tests check a conserved quantity (energy, angular momentum) over at least 10⁴ steps and report the drift, not just a pass/fail.
- Reference values come from JPL Horizons fixtures in `tests/unit/fixtures/`, never from memory.
