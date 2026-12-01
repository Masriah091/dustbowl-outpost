// main.ts — Dustbowl Outpost entrypoint (copy-pattern).
// The game itself lives in game/ and was rendered by its own code; this file
// only carries the finished files into the output directory and asks the
// kit's buildDossier to describe them. It renders nothing.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (existsSync(src)) cpSync(src, join(outDir, part), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
