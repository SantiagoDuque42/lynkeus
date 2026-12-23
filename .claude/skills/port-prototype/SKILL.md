---
name: port-prototype
description: Port a single-file HTML prototype from prototypes/ (built in Claude chat) into a Lynkeus scene on the shared engine. Use when the user asks to port, import or bring in a prototype.
argument-hint: "[prototypes/file.html]"
---

Port the prototype at `$0` into a Lynkeus scene.

The prototype follows `docs/chat-prototyping.md`: a header comment with id, sources and approximations, and code split into CONSTANTS, SIM, RENDER, UI and BOOT sections. If it doesn't follow those conventions, say so and work from what is there.

## 1. Read and inventory (no edits yet)

Read the whole file. Then present a short inventory:

- What it shows and how the user interacts with it
- Physics and data: which functions compute state, which constants and libraries they use, which data they load
- Render pieces: objects, materials, custom shaders, post-processing
- UI controls and their ranges
- Differences from repo conventions: units, time scale, frames, float32 use in SIM, allocation in the frame loop
- Its `approx:` line and any `APPROX:` comments

Then propose the mapping: what reuses existing engine code, what becomes new `src/sim` code (with which tests), what stays scene-local. Wait for the user's go-ahead if the mapping adds anything to `src/core`, `src/sim` or `src/render`.

## 2. Port

1. Create the scene with the `new-scene` skill, using the prototype's id.
2. CONSTANTS: reuse `src/core/constants.ts`; add only new constants, with sources.
3. SIM: move reusable physics to `src/sim/` with unit tests; replace the prototype's own time handling with `Epoch` and its ephemeris calls with `ctx.ephemeris`. Convert units and frames to the repo's conventions.
4. RENDER: rebuild the objects in `index.ts`; move custom shaders to `src/render/shaders/`; route positions through the floating origin; remove per-frame allocations.
5. UI: turn controls into the scene's `params` schema.
6. BOOT: drop it; the engine provides renderer, loop, resize and time bar.
7. Copy the prototype's header facts (sources, approximations) into the scene's `README.md`.

Do not edit the file in `prototypes/`; it is the reference.

## 3. Verify

1. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:visual`.
2. Open the prototype file and the new scene side by side in the preview at the same epoch and camera, and compare.
3. Where the scene makes accuracy claims, check them against Horizons fixtures.

## 4. Report

List what was ported, what changed on purpose (and why), what was dropped, and any numeric differences from the prototype with their cause, for example "positions now differ by ~0.02° because light-time correction is applied".
