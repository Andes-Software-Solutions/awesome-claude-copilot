#!/usr/bin/env node
// Mirrors each plugin's shared folders (skills/, scripts/) from one harness tree to the others, and
// regenerates the Codex agents from the Claude ones.
//
// No harness loads files outside a plugin root, and symlinks do not survive a Windows
// checkout, so shared content exists once per tree. Edit it under claude/, then run this script.
// The audit (mirror/*, codex-agents/*) fails while the copies differ.
//
//   node scripts/sync-shared.mjs                      copy claude/ -> copilot/ and codex/
//   node scripts/sync-shared.mjs --from=copilot       copy copilot/ -> claude/ and codex/
//   node scripts/sync-shared.mjs --plugin=andes-core  one plugin only
//   node scripts/sync-shared.mjs --check              report differences, write nothing
//   node scripts/sync-shared.mjs --force              overwrite destination files that carry
//                                                     uncommitted edits
//
// Exit codes: 0 in sync, 10 differences (--check), 2 refused, 1 the script failed.
//
// Files are copied byte for byte: the vendored angular-developer skill is hash-pinned.
// Text comparison normalizes line endings, because a Windows checkout holds CRLF. Binary files
// (a NUL in the first 8,000 bytes, git's heuristic) compare byte for byte: decoding a font as
// UTF-8 maps every invalid sequence to U+FFFD, so two different fonts could compare equal.
// Python bytecode and installed packages are build output, never mirrored.
// The Codex agents always come from claude/, whatever --from says. They are generated, so --force
// does not apply to them: an edit made there is lost.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareCodexAgents } from './build-codex-agents.mjs';

export const TREES = { claude: 'claude', copilot: 'copilot', codex: 'codex' };
// The shared folders each tree carries. scripts/ holds the hook scripts, and Codex ships no hooks: its
// CLI notifies on its own.
export const MIRRORED = { claude: ['skills', 'scripts'], copilot: ['skills', 'scripts'], codex: ['skills'] };
// Plugins that ship only under copilot/: Claude Code has built-in document skills. Never mirrored.
export const COPILOT_ONLY = ['andes-documents'];

const normalize = (buf) => buf.toString('utf8').replace(/\r\n?/g, '\n');
const isBinary = (buf) => buf.subarray(0, 8000).includes(0);
const sameContent = (a, b) => (isBinary(a) || isBinary(b) ? a.equals(b) : normalize(a) === normalize(b));
const SKIPPED_DIRS = new Set(['__pycache__', 'node_modules']);
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const subdirs = (p) => (isDir(p) ? readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : []);

function walk(abs, rel = '') {
  if (!isDir(abs)) return [];
  const out = [];
  for (const e of readdirSync(abs, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) {
      if (!SKIPPED_DIRS.has(e.name)) out.push(...walk(join(abs, e.name), r));
    } else out.push(r);
  }
  return out.sort();
}

// One entry per file that differs. `source` and `dest` are repo-relative, forward-slashed.
//   missing: in the source tree only    extra: in the destination tree only    drift: both, different
export function compareMirrors(root, { from = 'claude', plugin } = {}) {
  const names = new Set(Object.values(TREES).flatMap((t) => subdirs(join(root, t))));
  const targets = Object.keys(TREES).filter((t) => t !== from);
  const diffs = [];
  for (const [to, p] of targets.flatMap((t) => [...names].sort().map((n) => [t, n]))) {
    if ((plugin && p !== plugin) || COPILOT_ONLY.includes(p)) continue;
    for (const folder of MIRRORED[from].filter((f) => MIRRORED[to].includes(f))) {
      const srcRel = `${TREES[from]}/${p}/${folder}`;
      const dstRel = `${TREES[to]}/${p}/${folder}`;
      const src = walk(join(root, srcRel));
      const dst = new Set(walk(join(root, dstRel)));
      for (const f of src) {
        const entry = { plugin: p, source: `${srcRel}/${f}`, dest: `${dstRel}/${f}` };
        if (!dst.delete(f)) diffs.push({ kind: 'missing', ...entry });
        else if (!sameContent(readFileSync(join(root, entry.source)), readFileSync(join(root, entry.dest)))) {
          diffs.push({ kind: 'drift', ...entry });
        }
      }
      for (const f of dst) diffs.push({ kind: 'extra', plugin: p, source: `${srcRel}/${f}`, dest: `${dstRel}/${f}` });
    }
  }
  return diffs;
}

// Destination files git reports as modified or untracked; overwriting them would lose work.
function uncommitted(root, trees) {
  try {
    const out = execFileSync('git', ['status', '--porcelain', '-z', '--untracked-files=all', '--', ...trees],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return new Set(out.split('\0').filter(Boolean).map((l) => l.slice(3)));
  } catch {
    return new Set();
  }
}

function pruneEmpty(abs) {
  if (!isDir(abs)) return;
  for (const e of readdirSync(abs, { withFileTypes: true })) if (e.isDirectory()) pruneEmpty(join(abs, e.name));
  if (!readdirSync(abs).length) rmSync(abs, { recursive: true });
}

function main(argv) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const value = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const from = value('from') ?? 'claude';
  const plugin = value('plugin');
  const check = argv.includes('--check');
  const force = argv.includes('--force');
  const known = argv.every((a) => ['--check', '--force'].includes(a) || /^--(from|plugin)=/.test(a));
  if (!known || !(from in TREES)) {
    console.error('Usage: node scripts/sync-shared.mjs [--from=claude|copilot|codex] [--plugin=<name>] [--check] [--force]');
    return 1;
  }
  const targets = Object.values(TREES).filter((t) => t !== TREES[from]);
  const others = targets.map((t) => `${t}/`).join(' and ');
  const diffs = compareMirrors(root, { from, plugin });

  if (check) {
    const agentDiffs = compareCodexAgents(root, { plugin });
    for (const d of diffs) console.log(`${d.kind.padEnd(7)} ${d.dest}`);
    for (const d of agentDiffs) console.log(`${d.kind.padEnd(7)} ${d.dest ?? `${d.source}: ${d.message}`}`);
    const total = diffs.length + agentDiffs.length;
    console.log(total ? `${total} file(s) under ${others} are out of date.` : 'Mirrors and Codex agents are in sync.');
    return total ? 10 : 0;
  }

  const dirty = uncommitted(root, targets);
  const blocked = diffs.filter((d) => d.kind !== 'missing' && dirty.has(d.dest));
  if (blocked.length && !force) {
    console.error(`Refused: these files under ${others} carry uncommitted edits that the sync would overwrite or delete.`);
    for (const d of blocked) console.error(`  ${d.dest}`);
    console.error('Sync from the tree that holds the edit with --from=<tree>, or pass --force to discard them.');
    return 2;
  }

  for (const d of diffs) {
    if (d.kind === 'extra') rmSync(join(root, d.dest));
    else {
      mkdirSync(dirname(join(root, d.dest)), { recursive: true });
      copyFileSync(join(root, d.source), join(root, d.dest));
    }
    console.log(`${d.kind === 'extra' ? 'removed' : 'copied '} ${d.dest}`);
  }
  if (diffs.some((d) => d.kind === 'extra')) {
    for (const [tree, folders] of Object.entries(MIRRORED).filter(([t]) => t !== from)) {
      for (const p of subdirs(join(root, TREES[tree]))) for (const folder of folders) pruneEmpty(join(root, TREES[tree], p, folder));
    }
  }
  console.log(diffs.length ? `Synced ${diffs.length} file(s) from ${TREES[from]}/ to ${others}.` : 'Mirrors are in sync.');

  const agentDiffs = compareCodexAgents(root, { plugin });
  for (const d of agentDiffs.filter((x) => x.kind !== 'invalid')) {
    if (d.kind === 'extra') rmSync(join(root, d.dest));
    else {
      mkdirSync(dirname(join(root, d.dest)), { recursive: true });
      writeFileSync(join(root, d.dest), d.content);
    }
    console.log(`${d.kind === 'extra' ? 'removed' : 'rendered'} ${d.dest}`);
  }
  const invalid = agentDiffs.filter((d) => d.kind === 'invalid');
  for (const d of invalid) console.error(`Cannot render ${d.source}: ${d.message}`);
  return invalid.length ? 1 : 0;
}

const isMain = (() => {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
})();
if (isMain) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) {
    console.error(`Sync failed: ${e.message}`);
    process.exitCode = 1;
  }
}
