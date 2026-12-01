// GLOAMMIRE — hand-in entrypoint (copy pattern, authored for this repo)
// Copies the finished game + screenshots into MAKEFUN_OUTPUT_DIR and
// writes a make.fun dossier describing exactly what was handed in.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countHandedIn(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countHandedIn(join(dir, entry.name)) : 1;
  }
  return n;
}

function reportHandIn(outDir: string, dossierSize: number): void {
  const files = countHandedIn(join(outDir, "game")) + countHandedIn(join(outDir, "screenshots"));
  console.log(`GLOAMMIRE hand-in: ${files} game+screenshot files copied to ${outDir}, dossier of ${dossierSize} bytes written.`);
}

const dossierBytes = buildDossier(outDir, caps);
writeFileSync(join(outDir, "dossier.json"), dossierBytes);
reportHandIn(outDir, dossierBytes.length);
