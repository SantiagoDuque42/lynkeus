---
name: new-scene
description: Create a new Lynkeus visualization scene with its folder, registry entry, parameter schema and visual smoke test. Use when the user asks for a new scene or visualization in the repo.
argument-hint: "[scene-id] [short description]"
---

Create a new Lynkeus scene. Scene id: `$0`. Description: $ARGUMENTS

If no id was given, propose a kebab-case id from the description and confirm it before creating files.

## Steps

1. Read `docs/architecture.md` (scene contract) and look at one existing scene in `src/scenes/` as a reference for structure and style.
2. Check that `src/scenes/<id>/` doesn't exist and that the id isn't already in `src/scenes/registry.ts`.
3. Create `src/scenes/<id>/`:
   - `index.ts`: exports a `SceneModule` with `id`, `title`, `frame` (`"icrf"` for anything astronomical, otherwise `"local"`), `params`, `init`, `update`, `dispose`. Start with a minimal visible object so the scene renders something immediately.
   - `params.ts`: the Tweakpane parameter schema, with units in labels (`"Time step (s)"`).
   - `README.md`: what the scene shows, its data sources, its accuracy claims and any `APPROX:` simplifications.
   - `sim.ts` only if the scene needs scene-specific pure functions. Anything reusable goes in `src/sim/` instead, with tests.
4. Register the scene in `src/scenes/registry.ts` as a lazy import, keeping entries alphabetical.
5. Add the id to the scene list in `tests/visual/scenes.spec.ts` so the smoke test covers it.
6. Make sure `dispose()` releases everything `init()` created.

## Verify

1. `pnpm typecheck`, `pnpm lint`, `pnpm test`.
2. Open `#<id>` in the preview and confirm it renders.
3. `pnpm test:visual` and open the new screenshot in `test-results/`.

Report the files created and anything left for the user to decide.
