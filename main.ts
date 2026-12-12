// BELLDEEP entrypoint (Node 22, standard library only).
//
// Hands the game in: copies this directory's game/ and screenshots/ to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the vendored make.fun
// library. The program runs twice and both runs must write the same
// bytes, so it does nothing time- or order-dependent: the copies are
// recursive filesystem copies and the dossier is a pure function of
// the files handed in.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The gate's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse anyway (too many or too
// large screenshots, game/ over its file/byte/path caps).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: every reason buildDossier could refuse, listed ----

import { closeSync, lstatSync, openSync, readdirSync, readSync } from "node:fs";

function countTree(root: string, problems: string[]): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const stack = [""];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === "" ? root : join(root, rel), { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${rel === "" ? "game/" : `game/${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === "" ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        problems.push(`dossier cap: game/${path} is a path of ${Buffer.byteLength(path)} bytes (max ${GAME_PATH_MAX_BYTES.toLocaleString("en-US")})`);
      }
      const full = join(root, path);
      const stat = lstatSync(full);
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) bytes += stat.size;
      else problems.push(`dossier: game/${path} is a symbolic link or special file`);
    }
  }
  return { entries, bytes };
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const gameRoot = join(dir, "game");
  let indexBytes = -1;
  if (!existsSync(gameRoot)) {
    problems.push("dossier: game/ is missing or not a directory");
  } else {
    const { entries, bytes } = countTree(gameRoot, problems);
    if (entries > 993) problems.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
    if (bytes > 50331648) problems.push(`dossier cap: game/'s files come to ${bytes} bytes (max 50,331,648)`);
    const indexPath = join(gameRoot, "index.html");
    if (existsSync(indexPath)) indexBytes = lstatSync(indexPath).size;
    else problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    if (indexBytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
    }
  }
  const shotsDir = join(dir, "screenshots");
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    problems.push("dossier: screenshots/ is missing or not a directory");
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push("dossier: screenshots/ holds no image");
    if (shots.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    }
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${lstatSync(path).size} bytes (max ${maxShotBytes})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, "r");
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? "reason" : "reasons"}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join("\n");
}
