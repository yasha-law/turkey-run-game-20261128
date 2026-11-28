// Gobble Run: The Great Turkey Escape — entry point for the make.fun runner.
//
// What this file does, in order:
//   1. Work out where this entry lives on disk and where the output goes
//      (MAKEFUN_OUTPUT_DIR when the harness sets it, /output otherwise).
//   2. Mirror the static game/ folder and the screenshots/ folder into the
//      output directory, so the entry is fully self-contained there.
//   3. Ask the vendored dossier builder to describe that output directory
//      and drop the resulting dossier.json next to the copied files.
//
// Node 22 standard library only; the one import beyond that is the vendored
// makefun-game.ts helper the bounty ships for step 3.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps the bounty scores against. Kept as one literal object so
// the numbers are easy to audit against the competition brief.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mirrorIntoOutput(folderName: string): void {
  const from = join(entryDir, folderName);
  const to = join(outputDir, folderName);
  cpSync(from, to, { recursive: true, force: true });
}

mkdirSync(outputDir, { recursive: true });
mirrorIntoOutput('game');
mirrorIntoOutput('screenshots');

const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);

console.log(`gobble-run: game + screenshots copied to ${outputDir}, dossier.json written (${dossierBytes.length} bytes)`);
