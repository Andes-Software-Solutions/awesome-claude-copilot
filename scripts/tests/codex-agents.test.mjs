// The generator that renders Codex agents and the installer andes-init runs. Neither has a per-tree
// copy to compare here (mirror/* covers the installer), so ANDES_TREE does not apply.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODEX_MODEL, MANAGED_MARKER, compareCodexAgents, renderCodexAgent } from '../build-codex-agents.mjs';

const INSTALLER = fileURLToPath(new URL('../../claude/andes-core/skills/andes-init/scripts/install-codex-agents.mjs', import.meta.url));

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'andes-codex-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function write(path, text) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, text);
}

// --- generator ---------------------------------------------------------------

const agent = ({ name = 'andes-csharp-code-reviewer', tools = 'Read, Bash, mcp__plugin_andes-core_microsoft-learn__microsoft_docs_search', body = '# Reviewer\n\nUse `a\\b` and "quotes".' } = {}) => [
  '---', `name: ${name}`, 'description: Reviews "C#". Use PROACTIVELY after edits.', 'model: opus', `tools: ${tools}`,
  'skills:', '  - csharp-standards', '  - csharp-async', '---', '', body, '',
].join('\r\n');

test('renders a marked TOML file with the body verbatim, whatever the line endings', () => {
  const toml = renderCodexAgent(agent(), 'claude/x/agents/y.md');
  assert.ok(toml.startsWith(MANAGED_MARKER));
  assert.ok(!toml.includes('\r'));
  assert.match(toml, /^name = "andes-csharp-code-reviewer"$/m);
  assert.match(toml, /^description = "Reviews \\"C#\\"\. Use after edits\."$/m);
  assert.match(toml, new RegExp(`^model = "${CODEX_MODEL}"$`, 'm'));
  assert.match(toml, /^model_reasoning_effort = "high"$/m);
  assert.ok(toml.endsWith('# Reviewer\n\nUse `a\\b` and "quotes".\n\'\'\'\n'));
});

test('restates the frontmatter limits that Codex cannot enforce', () => {
  const readOnly = renderCodexAgent(agent(), 'x');
  assert.match(readOnly, /open these installed skills and follow them: `csharp-standards`, `csharp-async`\./);
  assert.match(readOnly, /call only `microsoft_docs_search`\./);
  assert.match(readOnly, /Never run a command that edits a source file/);
  assert.doesNotMatch(renderCodexAgent(agent({ tools: 'Read, Write, Edit' }), 'x'), /Never run a command that edits a source file/);
});

test('refuses an agent it cannot express', () => {
  assert.throws(() => renderCodexAgent(agent({ name: 'andes-unknown' }), 'x'), /CODEX_EFFORT/);
  assert.throws(() => renderCodexAgent(agent({ body: "a ''' b" }), 'x'), /literal string/);
  assert.throws(() => renderCodexAgent('no frontmatter', 'x'), /frontmatter/);
});

test('reports missing, drifted, extra, and invalid agents', (t) => {
  const root = tempDir(t);
  const src = (n) => join(root, 'claude/andes-p/agents', `${n}.md`);
  const out = (n) => join(root, 'codex/andes-p/agents', `${n}.toml`);
  const kinds = () => compareCodexAgents(root).map((d) => d.kind).sort();

  write(src('andes-csharp-code-reviewer'), agent());
  assert.deepEqual(kinds(), ['missing']);
  const [{ content }] = compareCodexAgents(root);
  write(out('andes-csharp-code-reviewer'), content.replace(/\n/g, '\r\n'));
  assert.deepEqual(kinds(), []);
  write(out('andes-csharp-code-reviewer'), `${content}# edited\n`);
  write(out('andes-gone'), content);
  write(src('andes-unknown'), agent({ name: 'andes-unknown' }));
  assert.deepEqual(kinds(), ['drift', 'extra', 'invalid']);
});

// --- installer ---------------------------------------------------------------

const managed = (name, extra = '') => `${MANAGED_MARKER} test\nname = "${name}"\n${extra}`;

// The layout of ~/.codex/plugins/cache/andes, with the installer inside andes-core as Codex installs it.
function cache(t, version = '1.10.0') {
  const root = tempDir(t);
  const plugin = (name, v = version) => join(root, 'cache/andes', name, v);
  const script = join(plugin('andes-core'), 'skills/andes-init/scripts/install-codex-agents.mjs');
  mkdirSync(join(script, '..'), { recursive: true });
  copyFileSync(INSTALLER, script);
  write(join(plugin('andes-core'), 'agents/andes-writer.toml'), managed('andes-writer'));
  write(join(plugin('andes-dotnet'), 'agents/andes-reviewer.toml'), managed('andes-reviewer'));
  const home = join(root, 'home');
  const dest = join(home, 'agents');
  const run = (...args) => {
    const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...process.env, CODEX_HOME: home } });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  return { root, plugin, home, dest, run, installed: () => (existsSync(dest) ? readdirSync(dest).sort() : []) };
}

test('--check reports pending agents and writes nothing', (t) => {
  const c = cache(t);
  const r = c.run('--check');
  assert.equal(r.status, 10, r.out);
  assert.match(r.out, /create\s+andes-reviewer\.toml/);
  assert.ok(!existsSync(c.home));
});

test('installs into CODEX_HOME, then has nothing left to do', (t) => {
  const c = cache(t);
  assert.equal(c.run().status, 0);
  assert.deepEqual(c.installed(), ['andes-reviewer.toml', 'andes-writer.toml']);
  assert.equal(c.run('--check').status, 0);
  assert.match(c.run().out, /Up to date/);
});

test('updates a managed agent that differs and ignores line endings', (t) => {
  const c = cache(t);
  write(join(c.dest, 'andes-writer.toml'), managed('andes-writer', 'old = 1\n'));
  write(join(c.dest, 'andes-reviewer.toml'), managed('andes-reviewer').replace(/\n/g, '\r\n'));
  const r = c.run();
  assert.match(r.out, /update\s+andes-writer\.toml/);
  assert.match(r.out, /current\s+andes-reviewer\.toml/);
  assert.equal(readFileSync(join(c.dest, 'andes-writer.toml'), 'utf8'), managed('andes-writer'));
});

test('never changes a file without the marker', (t) => {
  const c = cache(t);
  write(join(c.dest, 'andes-writer.toml'), 'name = "mine"\n');
  write(join(c.dest, 'other.toml'), 'name = "other"\n');
  const r = c.run();
  assert.match(r.out, /keep\s+andes-writer\.toml/);
  assert.equal(readFileSync(join(c.dest, 'andes-writer.toml'), 'utf8'), 'name = "mine"\n');
  assert.deepEqual(c.installed(), ['andes-reviewer.toml', 'andes-writer.toml', 'other.toml']);
});

test('never writes through a dangling symlink', (t) => {
  const c = cache(t);
  const target = join(c.root, 'elsewhere');
  const link = join(c.dest, 'andes-writer.toml');
  mkdirSync(c.dest, { recursive: true });
  // A junction needs no privilege on Windows; other platforms ignore the type.
  symlinkSync(target, link, 'junction');
  const r = c.run();
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /keep\s+andes-writer\.toml/);
  assert.ok(lstatSync(link).isSymbolicLink());
  assert.ok(!existsSync(target));
});

test('removes the agents of an uninstalled plugin', (t) => {
  const c = cache(t);
  c.run();
  rmSync(join(c.root, 'cache/andes/andes-dotnet'), { recursive: true });
  assert.match(c.run().out, /remove\s+andes-reviewer\.toml/);
  assert.deepEqual(c.installed(), ['andes-writer.toml']);
});

test('reads the plugin version that ships the script, and the newest one when that is absent', (t) => {
  const c = cache(t);
  write(join(c.plugin('andes-dotnet', '1.9.0'), 'agents/andes-old.toml'), managed('andes-old'));
  write(join(c.plugin('andes-angular', '1.9.0'), 'agents/andes-angular.toml'), managed('1.9.0'));
  write(join(c.plugin('andes-angular', '1.11.0'), 'agents/andes-angular.toml'), managed('1.11.0'));
  c.run();
  assert.deepEqual(c.installed(), ['andes-angular.toml', 'andes-reviewer.toml', 'andes-writer.toml']);
  assert.equal(readFileSync(join(c.dest, 'andes-angular.toml'), 'utf8'), managed('1.11.0'));
});

test('removes nothing when it runs from a plugin that carries no Codex agents', (t) => {
  const c = cache(t);
  c.run();
  for (const p of ['andes-core', 'andes-dotnet']) rmSync(join(c.plugin(p), 'agents'), { recursive: true });
  assert.equal(c.run().status, 2);
  assert.deepEqual(c.installed(), ['andes-reviewer.toml', 'andes-writer.toml']);
});

test('rejects an unknown argument', (t) => {
  const c = cache(t);
  assert.equal(c.run('--chek').status, 1);
  assert.deepEqual(c.installed(), []);
});
