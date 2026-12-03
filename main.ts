// Slipstream GP v2 — the hand-in for best-racing-game-20261202-2000 (Node 22, stdlib only).
//
// What this file does, in plain terms: it takes the finished game in game/ (plain static
// files a desktop browser loads offline — game/index.html plus its ES modules, no libraries,
// no network requests) together with the four screenshots in screenshots/, stages both into
// the output directory, and writes output/dossier.json — the summary the judge reads — using
// the vendored make.fun library. Before it trusts the library's verdict it runs its own
// preflight over the staged tree, so a refusal is reported with every reason at once instead
// of one at a time.
//
// The game itself: sit in a rival's slipstream to charge BOOST, spend it on the straights,
// and mind GRIP — every boost burns it, and when it runs low the car slides wide. Twelve
// named rivals (each with one counter, learned in the codex), eight cars, six tracks, six
// weathers, forty upgrades, three modes, ten feats.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const SOURCE_DIR = fileURLToPath(new URL('.', import.meta.url));
const DEST_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the dossier's
// bytes; the rest refuse an entry the scorer would refuse — more than 4 screenshots or one
// over 256 KiB; more than 993 entries in game/ or 48 MiB of game files in all; a path under
// game/ over 1000 bytes. game/ is counted beside /output's own 1000-entry cap.
const HANDIN_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

handIn();

function handIn(): void {
  stageTree();
  try {
    writeFileSync(join(DEST_DIR, 'dossier.json'), buildDossier(DEST_DIR, HANDIN_CAPS));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; the preflight below lists every one, each
    // path with the cap it is over. The grader keeps a run's output from you, so a local
    // run (above) is where you read this before you submit.
    console.error(refusalSummary(preflight(DEST_DIR, HANDIN_CAPS), err));
    process.exitCode = 1;
  }
}

/** Copy game/ and screenshots/ from beside this file into the output directory. */
function stageTree(): void {
  mkdirSync(DEST_DIR, { recursive: true });
  cpSync(join(SOURCE_DIR, 'game'), join(DEST_DIR, 'game'), { recursive: true });
  mkdirSync(join(DEST_DIR, 'screenshots'), { recursive: true });
  if (existsSync(join(SOURCE_DIR, 'screenshots'))) {
    cpSync(join(SOURCE_DIR, 'screenshots'), join(DEST_DIR, 'screenshots'), { recursive: true });
  }
}

type TreeFile = { rel: string; bytes: number };
type TreeScan = { files: TreeFile[]; dirs: string[]; entries: number; byTop: Map<string, number> };

/** Walk a directory recursively and record every file, directory, and entry count. */
function scanTree(root: string): TreeScan {
  const scan: TreeScan = { files: [], dirs: [], entries: 0, byTop: new Map() };
  const walk = (dir: string, rel: string): void => {
    let kids;
    try {
      kids = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const kid of kids) {
      const kidRel = rel === '' ? kid.name : `${rel}/${kid.name}`;
      scan.entries++;
      if (rel === '') scan.byTop.set(kid.name, (scan.byTop.get(kid.name) ?? 0) + 1);
      const full = join(dir, kid.name);
      if (kid.isDirectory()) {
        scan.dirs.push(kidRel);
        walk(full, kidRel);
      } else if (kid.isFile()) {
        scan.files.push({ rel: kidRel, bytes: lstatSync(full).size });
      }
    }
  };
  walk(root, '');
  return scan;
}

const fmt = (n: number): string => n.toLocaleString('en-US');

/**
 * Every reason buildDossier would refuse the staged tree, one line each. The game tree is
 * checked against its caps (entries, bytes, path length, index.html present and small
 * enough), and screenshots/ against its own (count, size, PNG/JPEG magic bytes, sane names).
 * Symlinks and special files are refused outright — the tree holds plain files only.
 */
function preflight(dest: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dest, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxGameBytes = caps.game_max_bytes ?? Infinity;
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    const scan = scanTree(gameDir);
    const tooLong = scan.files
      .filter((f) => Buffer.byteLength(f.rel) > maxPathBytes)
      .map((f) => `dossier cap: game/${f.rel} is a path of ${fmt(Buffer.byteLength(f.rel))} bytes (max ${fmt(maxPathBytes)})`);
    problems.push(...tooLong.slice(0, 5));
    if (tooLong.length > 5) problems.push(`dossier cap: ... and ${fmt(tooLong.length - 5)} more paths under game/ over ${fmt(maxPathBytes)} bytes`);
    if (scan.entries > maxEntries) {
      const biggest = [...scan.byTop.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `game/${top}/ (${fmt(count)})`);
      problems.push(
        `dossier cap: game/ has ${fmt(scan.entries)} files and directories (max ${fmt(maxEntries)})` +
          (biggest.length > 0 ? `; the most in ${biggest.join(', ')}` : ''),
      );
    }
    const totalBytes = scan.files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > maxGameBytes) {
      const largest = [...scan.files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `game/${f.rel} (${fmt(f.bytes)} bytes)`);
      problems.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxGameBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = scan.files.find((f) => f.rel === 'index.html');
    if (scan.dirs.includes('index.html')) problems.push('dossier: game/index.html is a directory, not the page');
    else if (index === undefined) problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dest, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every preflight problem, then buildDossier's own words. */
function refusalSummary(problems: string[], err: Error): string {
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
