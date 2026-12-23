// PostToolUse hook: format the file Claude just edited or wrote with Biome.
// Reads the hook's JSON from stdin and uses tool_input.file_path.
// Calls Biome's own launcher through Node so it works the same in Git Bash
// and PowerShell, with no jq or shell quoting involved. Never fails the turn.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { extname, join } from "node:path";

const FORMATTED = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".jsonc", ".css"]);

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  raw += chunk;
});
process.stdin.on("end", () => {
  let file;
  try {
    file = JSON.parse(raw)?.tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!file || !FORMATTED.has(extname(file).toLowerCase())) process.exit(0);

  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const biome = join(root, "node_modules", "@biomejs", "biome", "bin", "biome");
  if (!existsSync(biome)) process.exit(0); // Biome not installed yet: skip silently

  spawnSync(process.execPath, [biome, "format", "--write", "--no-errors-on-unmatched", file], {
    cwd: root,
    stdio: "ignore",
  });
  process.exit(0);
});
