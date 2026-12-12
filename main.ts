// Entrypoint for The Lantern Keeper's Maze: stage the playable game and
// its screenshots into the output directory, then seal the dossier the
// scorer recomputes from exactly those files.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps the gate enforces; only text_max_bytes shapes the bytes.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countTree(path);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

function stageTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in repository`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  const { files, bytes } = countTree(to);
  console.log(`staged ${name}/: ${files} files, ${bytes} bytes`);
}

function requireScreenshots(): string[] {
  const dir = join(outputDir, 'screenshots');
  const shots = readdirSync(dir)
    .filter((name) => /\.(jpe?g|png)$/i.test(name))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
  }
  for (const shot of shots) {
    const size = statSync(join(dir, shot)).size;
    if (size > DOSSIER_CAPS.screenshots.max_bytes) {
      throw new Error(`${shot} is ${size} bytes, over the screenshot cap`);
    }
  }
  return shots;
}

mkdirSync(outputDir, { recursive: true });
stageTree('game');
stageTree('screenshots');
const shots = requireScreenshots();
writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, DOSSIER_CAPS));
console.log(`dossier sealed for ${shots.join(', ')} in ${outputDir}`);
