// Episode One: The Ferryman's Daughter of Larkwater — a fishing game for
// the make.fun best-fishing-game bounty. The game itself is the static
// site under game/ (index.html plus ES modules, no library, no network
// request, procedural WebAudio). This program hands it in: it copies game/
// and screenshots/ from beside this file into /output and writes
// /output/dossier.json with the vendored make.fun library, so the judge's
// contact sheet and source outline describe exactly these files.
//
// Local check, outside the grader's container:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it by opening game/index.html in a desktop browser, or serve the
// folder with any static file server. Screenshots are deterministic:
// game/index.html?shot=cover|bite|ledger|legendary&seed=7

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB, game/ at most 993
// entries and 48 MiB, paths at most 1000 bytes, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // Read-back guard: the hand-in is only done when the dossier on disk
  // parses, the game's entry page landed, and 3-4 screenshots came along.
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  if (!dossier || typeof dossier !== 'object') throw new Error('dossier.json did not parse back as an object');
  if (!existsSync(join(out, 'game', 'index.html'))) throw new Error('game/index.html missing from the hand-in');
  if (shots.length < 3 || shots.length > 4) throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
  console.log(`dossier.json written and read back: game/, ${shots.length} screenshots, judge outline in /output.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
