// KEEP THE LAST BEAM: hand-in program.
// The keeper's last job each night is packing the lamp room: the playable
// game, the four photographs of it, and the dossier the judge reads. This
// file does that packing and nothing else; the game itself lives in game/.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Where this program sits is where the repository root is, no matter which
// directory the grader happened to launch it from.
const lampRoom = dirname(fileURLToPath(import.meta.url));

// The grader collects from /output. For a local rehearsal the same packing
// can be pointed at a scratch folder through the environment instead.
const harbour = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

interface Tally {
  files: number;
  bytes: number;
}

// Carry one folder across, crate by crate, keeping the shape of the tree
// and counting what went aboard so the log line at the end means something.
function ferryTree(fromDir: string, toDir: string, tally: Tally): void {
  mkdirSync(toDir, { recursive: true });
  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const source = join(fromDir, entry.name);
    const landed = join(toDir, entry.name);
    if (entry.isDirectory()) {
      ferryTree(source, landed, tally);
    } else if (entry.isFile()) {
      copyFileSync(source, landed);
      tally.files += 1;
      tally.bytes += statSync(source).size;
    }
    // Anything that is neither a plain file nor a folder stays behind:
    // the gate only accepts plain files, so shipping a link would sink us.
  }
}

// Start from a clean deck so a rehearsal run can never leave yesterday's
// cargo mixed in with tonight's.
function clearDeck(): void {
  for (const stale of ['game', 'screenshots', 'dossier.json']) {
    const target = join(harbour, stale);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
}

function packTheBeam(): void {
  mkdirSync(harbour, { recursive: true });
  clearDeck();

  const cargo: Tally = { files: 0, bytes: 0 };
  ferryTree(join(lampRoom, 'game'), join(harbour, 'game'), cargo);
  ferryTree(join(lampRoom, 'screenshots'), join(harbour, 'screenshots'), cargo);

  // The dossier caps are the bounty's own: a 160 KiB source text, at most
  // four screenshots of 256 KiB apiece, and the game tree limits the gate
  // rebuilds against, so both sides produce identical bytes.
  const dossier = buildDossier(lampRoom, {
    text_max_bytes: 163_840,
    screenshots: { max: 4, max_bytes: 262_144 },
    game_max_files: 993,
    game_max_bytes: 50_331_648,
    game_path_max_bytes: 1_000,
  });
  writeFileSync(join(harbour, 'dossier.json'), dossier);

  const kib = (n: number): string => `${(n / 1024).toFixed(1)} KiB`;
  console.log(
    `beam packed: ${cargo.files} files (${kib(cargo.bytes)}) + dossier.json (${kib(dossier.length)}) -> ${harbour}`,
  );
}

packTheBeam();
