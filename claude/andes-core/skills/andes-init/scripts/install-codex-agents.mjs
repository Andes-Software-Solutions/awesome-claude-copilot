#!/usr/bin/env node
// Installs the Andes agents of every installed Codex plugin into the user's Codex agents folder.
//
// Codex plugins cannot register agents (openai/codex#18988, #36855): Codex reads custom agents only
// from ~/.codex/agents/ and <repo>/.codex/agents/. Each Andes plugin carries its agents as TOML, and
// this script copies them.
//
//   node install-codex-agents.mjs --check         print what would change, write nothing
//   node install-codex-agents.mjs                 install, update, and remove
//   node install-codex-agents.mjs --dest=<dir>    another agents folder (default: $CODEX_HOME/agents,
//                                                 or ~/.codex/agents)
//
// Only files that start with the andes-managed marker are ever overwritten or removed. A managed file
// whose plugin is no longer installed is removed.
//
// Exit codes: 0 done or up to date, 10 changes pending (--check), 2 not run from an installed Codex
// plugin, 1 the script failed.

import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKER = '# andes-managed:';
const OWNER = 'andes-core';

const norm = (s) => s.replace(/\r\n?/g, '\n');
const subdirs = (p) => (existsSync(p) ? readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : []);
const tomls = (p) => (existsSync(p) ? readdirSync(p).filter((f) => f.endsWith('.toml')).sort() : []);
const byVersion = (a, b) => a.localeCompare(b, 'en', { numeric: true });

/** Agent files of andes-core and its sibling plugins, as a Map of file name to absolute path. */
export function findAgents(pluginRoot) {
  // Codex caches a plugin as <marketplace>/<plugin>/<version>/; a repository checkout has no version folder.
  const cached = basename(dirname(pluginRoot)) === OWNER;
  const siblings = cached ? dirname(dirname(pluginRoot)) : dirname(pluginRoot);
  const agents = new Map();
  for (const plugin of subdirs(siblings).filter((d) => d.startsWith('andes-'))) {
    let root = join(siblings, plugin);
    if (cached) {
      // Every Andes plugin shares one version, so prefer the one that ships this script.
      const versions = subdirs(root);
      const version = versions.includes(basename(pluginRoot)) ? basename(pluginRoot) : versions.sort(byVersion).at(-1);
      if (!version) continue;
      root = join(root, version);
    }
    for (const f of tomls(join(root, 'agents'))) agents.set(f, join(root, 'agents', f));
  }
  return agents;
}

/** Compares the plugins' agents with `dest`: { action: 'create'|'update'|'remove'|'keep'|'current', file, content? }. */
export function planInstall(agents, dest) {
  const plan = [];
  const installed = (file) => {
    const path = join(dest, file);
    // existsSync follows links, so it misses a dangling one, and writing there would create its target.
    const entry = lstatSync(path, { throwIfNoEntry: false });
    if (!entry) return null;
    const text = entry.isFile() ? norm(readFileSync(path, 'utf8')) : '';
    return { managed: text.startsWith(MARKER), text };
  };
  for (const [file, source] of agents) {
    const content = norm(readFileSync(source, 'utf8'));
    const now = installed(file);
    const action = !now ? 'create' : !now.managed ? 'keep' : now.text === content ? 'current' : 'update';
    plan.push({ action, file, content });
  }
  for (const file of tomls(dest)) {
    if (!agents.has(file) && installed(file)?.managed) plan.push({ action: 'remove', file });
  }
  return plan;
}

export function applyPlan(plan, dest) {
  for (const { action, file, content } of plan) {
    if (action === 'remove') rmSync(join(dest, file));
    else if (action === 'create' || action === 'update') {
      mkdirSync(dest, { recursive: true });
      writeFileSync(join(dest, file), content);
    }
  }
}

function main(argv) {
  const check = argv.includes('--check');
  const destArg = argv.find((a) => a.startsWith('--dest='))?.slice('--dest='.length);
  if (!argv.every((a) => a === '--check' || /^--dest=./.test(a))) {
    console.error('Usage: node install-codex-agents.mjs [--check] [--dest=<agents folder>]');
    return 1;
  }
  const dest = destArg ?? join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'agents');
  const agents = findAgents(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
  // andes-core always ships agents on Codex. Finding none means another harness's copy is running, and
  // continuing would read every installed agent as orphaned and remove it.
  if (!agents.size) {
    console.error('No Codex agents found next to this plugin. Run the copy that Codex installed.');
    return 2;
  }

  const plan = planInstall(agents, dest);
  const changes = plan.filter((p) => ['create', 'update', 'remove'].includes(p.action));
  console.log(`Agents folder: ${dest}`);
  for (const p of plan) {
    console.log(`  ${p.action.padEnd(7)} ${p.file}${p.action === 'keep' ? ' (exists and is not managed by andes; left alone)' : ''}`);
  }
  if (check) {
    console.log(changes.length ? `${changes.length} change(s) pending.` : 'Up to date.');
    return changes.length ? 10 : 0;
  }
  applyPlan(plan, dest);
  console.log(changes.length ? `${changes.length} change(s) applied. Start a new Codex session to load them.` : 'Up to date.');
  return 0;
}

const isMain = (() => {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
})();
if (isMain) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) {
    console.error(`Agent install failed: ${e.message}`);
    process.exitCode = 1;
  }
}
