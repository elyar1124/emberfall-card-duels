// Emberfall entrypoint (Node 22, standard library only).
//
// The game itself is the static site under game/ — open game/index.html in a
// desktop browser and it plays offline, no network requests. This program
// hands the entry in: it copies game/ and screenshots/ next to itself into
// the output directory (/output in the grader, $MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json with buildDossier from the vendored make.fun
// library. It is deterministic: same repository in, same bytes out, so it
// can be run twice in a no-network sandbox and compared byte for byte.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: at most 4 screenshots of at most 256 KiB,
// the game tree bounded in files, bytes and path length, and the dossier
// text itself capped. Passing them here means a local run refuses exactly
// what the grader would refuse, before anything is submitted.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
