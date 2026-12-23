---
paths:
  - "tools/**/*"
  - "public/data/**/*"
---

# Data tools

- `tools/` is a uv project. Add packages with `uv add --project tools <pkg>`; run scripts with `uv run --project tools python tools/<script>.py`.
- Raw downloads go to `tools/data/raw/` (gitignored). Scripts must be re-runnable from scratch: download if missing, then process.
- Output is little-endian binary in `public/data/`, plus a sidecar `<name>.json` with: fields, dtype per field, record count, units, source URL, source version, generation date.
- Keep outputs small: filter (for example by magnitude) and quantize in the script rather than in the browser.
- Each script has a docstring describing input, output and how to regenerate.
- Never commit API keys or tokens; read them from environment variables.
