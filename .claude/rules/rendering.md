---
paths:
  - "src/render/**/*"
  - "src/scenes/**/*"
  - "src/ui/**/*"
  - "tests/visual/**/*"
---

# Rendering and scene code

- Get state from `src/sim` or `ctx.ephemeris`; never compute physics inline in a scene. If a scene needs new physics, add it to `src/sim` with a test.
- Positions reach Three.js only through the floating-origin helper in `src/render`, which subtracts the camera focus in float64 and then casts.
- Convert frames only with `src/render/frames.ts`.
- `update()` allocates nothing: keep scratch `Vector3`, `Matrix4` and buffers as module-level or instance fields.
- `dispose()` releases every geometry, material, texture, render target and event listener the scene created. When adding a resource, add its disposal in the same change.
- Shaders live in `src/render/shaders/` as `.glsl` files imported with `?raw`; document uniforms and their units at the top of each shader.
- Colors for UI overlays and labels come from the CSS variables in `src/ui/theme.css`, so they work in light and dark.
- After visual changes, look at the scene in the preview. For a new or significantly changed scene, run `pnpm test:visual` and open its screenshot.
- WebGPU-only features need a WebGL fallback or a clear "not supported" message; check `ctx.renderer.capabilities`.
