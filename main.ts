/**
 * BotArena - Make.fun Dossier Builder Entry Point
 * 
 * This script runs under Node 22 (using native TypeScript support).
 * 1. Resolves its own directory (fileURLToPath(new URL('.', import.meta.url))).
 * 2. mkdirSync(out) and cpSync(join(here,'game'), join(out,'game'), {recursive:true}) and cpSync(join(here,'screenshots'), join(out,'screenshots'), {recursive:true}) where out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'.
 * 3. Calls buildDossier(out, caps) — reading from the OUTPUT directory — with the caps object and writes out/dossier.json.
 * 4. On DossierError or any error prints a clear stderr message and sets process.exitCode = 1.
 */

import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

function main() {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  try {
    mkdirSync(out, { recursive: true });
    cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  } catch (err) {
    console.error(`Failed to copy game/screenshots to output directory ${out}:`, err);
    process.exitCode = 1;
    return;
  }

  let dossierBytes: Uint8Array;
  try {
    dossierBytes = buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000
    });
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Dossier error: ${err.message}`);
    } else {
      console.error('Failed to build game dossier:', err);
    }
    process.exitCode = 1;
    return;
  }

  const targetPath = join(out, 'dossier.json');
  try {
    writeFileSync(targetPath, dossierBytes);
  } catch (err) {
    console.error(`Failed to write dossier to ${targetPath}:`, err);
    process.exitCode = 1;
    return;
  }
}

main();
