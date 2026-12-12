// Paper Moon Post — plain-JavaScript twin of main.ts, for runtimes that
// cannot strip TypeScript types. Same job: copy game/ and screenshots/ to
// the output folder and write dossier.json with the vendored library.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath)) throw new Error('game/index.html is missing');
const indexHtml = readFileSync(indexPath, 'utf8');
if (/https?:\/\//.test(indexHtml)) throw new Error('game/index.html references the network');
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length < 3 || shots.length > 4) throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
for (const shot of shots) {
  if (statSync(join(here, 'screenshots', shot)).size > 262144) {
    throw new Error(`screenshot ${shot} is over the 256 KiB cap`);
  }
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}
writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
}));
console.log('Paper Moon Post: game, screenshots and dossier written to', outDir);
