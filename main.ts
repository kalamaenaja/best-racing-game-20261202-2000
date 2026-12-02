// Slipstream GP — hand-in runner (Node 22, standard library only).
//
// What this file does, in order: it gathers the finished game (the static
// files under game/), the four screenshots under screenshots/, and a
// dossier.json that describes both for the judge, all into one folder —
// /output when the grader runs it, or $MAKEFUN_OUTPUT_DIR when you run it
// by hand to check the result first:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The dossier itself is built by the kit's vendored helper; this file only
// stages the inputs, picks the limits the helper is told to enforce, and,
// when the helper turns the entry away, spells out every objection instead
// of just the first one it hit.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

main();

function main(): void {
  stagePayload();
  writeDossier();
}

// Copy the game and its screenshots into the hand-in folder, creating it first.
function stagePayload(): void {
  mkdirSync(targetDir, { recursive: true });
  cpSync(join(entryRoot, 'game'), join(targetDir, 'game'), { recursive: true });
  mkdirSync(join(targetDir, 'screenshots'), { recursive: true });
  if (existsSync(join(entryRoot, 'screenshots'))) {
    cpSync(join(entryRoot, 'screenshots'), join(targetDir, 'screenshots'), { recursive: true });
  }
}

// The limits handed to buildDossier. text_max_bytes is the one that shapes
// how much prose the dossier may carry; the others are tripwires — an entry
// that breaks one would be turned away by the scorer, so catching it here,
// before it is submitted, saves a wasted hand-in.
function buildLimits(): DossierCaps {
  return {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
}

// Build dossier.json from the staged folder. On refusal, print a full
// account of what is wrong and leave the process failing.
function writeDossier(): void {
  const limits = buildLimits();
  try {
    writeFileSync(join(targetDir, 'dossier.json'), buildDossier(targetDir, limits));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(formatRefusal(targetDir, limits, err));
    process.exitCode = 1;
  }
}

// Every problem buildDossier would object to, gathered in one pass so the
// report names all of them instead of halting at the first.
function collectViolations(dir: string, limits: DossierCaps): string[] {
  return [...scanGameTree(dir, limits), ...scanShots(dir, limits)];
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function groupDigits(v: number): string {
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Walk game/ the way buildDossier walks it — every file, folder and link
// counts as an entry, and the files' sizes are added up — and note each
// rule the tree breaks.
function scanGameTree(dir: string, limits: DossierCaps): string[] {
  const problems: string[] = [];
  const gameRoot = join(dir, 'game');
  const maxEntries = limits.game_max_files ?? Infinity;
  const maxBytes = limits.game_max_bytes ?? Infinity;
  const maxPath = limits.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDir(gameRoot)) {
    problems.push('dossier: game/ is missing or is not a folder (the game lives there as plain files, index.html at the top)');
    return problems;
  }
  const files: Array<{ rel: string; size: number }> = [];
  const dirs: string[] = [];
  const overlong: string[] = [];
  const perTop = new Map<string, number>();
  let count = 0;
  const walk = (rel: string): void => {
    let entries;
    try {
      entries = readdirSync(rel === '' ? gameRoot : join(gameRoot, rel), { withFileTypes: true });
    } catch {
      problems.push(`dossier: game/${rel === '' ? '' : `${rel}/`} could not be listed`);
      return;
    }
    for (const e of entries) {
      const relPath = rel === '' ? e.name : `${rel}/${e.name}`;
      const pathBytes = Buffer.byteLength(relPath);
      if (pathBytes > maxPath) {
        overlong.push(`dossier cap: game/${relPath} runs ${groupDigits(pathBytes)} bytes long as a path (limit ${groupDigits(maxPath)})`);
      }
      count += 1;
      if (rel !== '') {
        const top = relPath.split('/')[0]!;
        perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
      const st = lstatSync(join(gameRoot, relPath));
      if (st.isDirectory()) {
        dirs.push(relPath);
        walk(relPath);
      } else if (st.isFile()) {
        files.push({ rel: relPath, size: st.size });
      } else {
        problems.push(`dossier: game/${relPath} is a link or special file (game/ takes plain files and folders only)`);
      }
    }
  };
  walk('');
  problems.push(...overlong.slice(0, 5));
  if (overlong.length > 5) {
    problems.push(`dossier cap: ... plus ${groupDigits(overlong.length - 5)} further paths under game/ longer than ${groupDigits(maxPath)} bytes`);
  }
  if (count > maxEntries) {
    const busiest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, n]) => `game/${top}/ (${groupDigits(n)})`);
    problems.push(`dossier cap: game/ holds ${groupDigits(count)} entries (limit ${groupDigits(maxEntries)})${busiest.length > 0 ? `; the busiest: ${busiest.join(', ')}` : ''}`);
  }
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > maxBytes) {
    const biggest = [...files].sort((a, b) => b.size - a.size).slice(0, 3).map((f) => `game/${f.rel} (${groupDigits(f.size)} bytes)`);
    problems.push(`dossier cap: game/ files total ${groupDigits(total)} bytes (limit ${groupDigits(maxBytes)}); biggest: ${biggest.join(', ')}`);
  }
  const index = files.find((f) => f.rel === 'index.html');
  if (dirs.includes('index.html')) {
    problems.push('dossier: game/index.html is a folder, not the page');
  } else if (index === undefined) {
    problems.push(`dossier: game/index.html is missing (the page the browser opens, at the top of game/)`);
  } else if (index.size > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is ${groupDigits(index.size)} bytes (limit ${groupDigits(INDEX_HTML_MAX_BYTES)})`);
  }
  return problems;
}

// Check screenshots/: plain files whose names do not start with '.', in name
// order, the way buildDossier reads them.
function scanShots(dir: string, limits: DossierCaps): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(limits.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or is not a folder (your PNG or JPEG shots live there; the first by name is the cover)');
    return problems;
  }
  let entries;
  try {
    entries = readdirSync(shotsDir, { withFileTypes: true });
  } catch {
    problems.push('dossier: screenshots/ could not be listed');
    return problems;
  }
  const shots = entries
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('dossier: screenshots/ has no image in it (the first by name is the cover)');
  if (shots.length > maxShots) {
    problems.push(`dossier cap: screenshots/ has ${groupDigits(shots.length)} files (limit ${groupDigits(maxShots)}): ${shots.join(', ')}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name} has a bad name: letters, digits and . _ -, 1 to 128 characters, and it must not start with . or -`);
    }
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > maxShotBytes) {
      problems.push(`dossier cap: screenshots/${name} is ${groupDigits(size)} bytes (limit ${groupDigits(maxShotBytes)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG (screenshots/ takes images only; keep notes like shots.json next to it)`);
    }
  }
  return problems;
}

// The stderr text when buildDossier turns the entry away: every problem
// found, then the helper's own first objection.
function formatRefusal(dir: string, limits: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = collectViolations(dir, limits);
  } catch {
    // A file that vanished mid-scan: the helper's own words below still say what it refused.
  }
  if (problems.length === 0) return `main.ts: dossier.json was not written: ${err.message}`;
  return [
    `main.ts: dossier.json was not written — buildDossier turned this entry away (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier halted at the first problem it found: ${err.message})`,
  ].join('\n');
}
