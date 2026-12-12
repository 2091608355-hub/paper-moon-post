// Paper Moon Post — entrypoint.
// The playable game lives in game/ as plain static files (one self-contained
// page, no network requests). This program copies game/ and screenshots/
// next to the output folder and writes dossier.json, the summary the judge
// reads, using the vendored make.fun library.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it by opening game/index.html in a desktop browser, or serve game/
// with any static file server.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly before copying if the entry is incomplete: the game page,
// 3-4 screenshots within the size cap, and no network references in the
// page (the game must play offline from static files).
import { readFileSync, readdirSync, statSync } from 'node:fs';

const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath)) throw new Error('game/index.html is missing');
const indexHtml = readFileSync(indexPath, 'utf8');
if (/https?:\/\//.test(indexHtml)) throw new Error('game/index.html references the network');
for (const marker of ['Paper Moon Post', 'End Turn', 'The Night Route', 'THE UNDELIVERED']) {
  if (!indexHtml.includes(marker)) throw new Error(`game/index.html is missing "${marker}"`);
}
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
}
for (const shot of shots) {
  const bytes = statSync(join(here, 'screenshots', shot)).size;
  if (bytes > 262144) throw new Error(`screenshot ${shot} is ${bytes} bytes, over the 256 KiB cap`);
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('Paper Moon Post: game, screenshots and dossier written to', outDir);
