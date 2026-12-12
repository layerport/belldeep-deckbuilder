// BELLDEEP — make.fun entry program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse
// an entry the scorer would refuse (too many or too large screenshots, a
// game/ tree over its file/byte/path caps, a missing or oversized index.html).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`BELLDEEP: wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: every reason buildDossier could refuse, listed ----

function countBytes(n: number): string {
  return n.toLocaleString('en-US');
}

// Walk out/game and out/screenshots the way buildDossier does and list every
// cap or rule the entry breaks, so a local run shows all of them at once
// instead of only the first one buildDossier stops at.
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let totalBytes = 0;
  const walk = (path: string, rel: string) => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel ? `${rel}/${item.name}` : item.name;
      if (Buffer.byteLength(childRel) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${childRel} is a path of ${countBytes(Buffer.byteLength(childRel))} bytes (max ${countBytes(GAME_PATH_MAX_BYTES)})`);
      }
      entries++;
      const childPath = join(path, item.name);
      if (item.isDirectory()) walk(childPath, childRel);
      else if (item.isFile()) totalBytes += lstatSync(childPath).size;
      else found.push(`dossier: game/${childRel} is a symbolic link or special file`);
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    walk(gameDir, '');
    if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${countBytes(entries)} files and directories (max ${countBytes(caps.game_max_files)})`);
    if (totalBytes > caps.game_max_bytes) found.push(`dossier cap: game/'s files come to ${countBytes(totalBytes)} bytes (max ${countBytes(caps.game_max_bytes)})`);
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) found.push('dossier: game/index.html is missing');
    else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${countBytes(lstatSync(indexPath).size)} bytes (max ${countBytes(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = caps.screenshots?.max ?? DOSSIER_MAX_IMAGES;
    const maxShotBytes = caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${countBytes(shots.length)} files (max ${countBytes(maxShots)})`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${countBytes(bytes)} bytes (max ${countBytes(maxShotBytes)})`);
    }
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
