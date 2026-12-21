// Renders each Claude agent as a Codex custom agent: claude/<plugin>/agents/<agent>.md becomes
// codex/<plugin>/agents/<agent>.toml.
//
// Codex plugins cannot register agents (openai/codex#18988, #36855); Codex reads them only from
// ~/.codex/agents/ and <repo>/.codex/agents/. The plugin therefore carries the files, and andes-init
// copies them there. The Claude agent is the only source, so the two rosters cannot drift.
//
// scripts/sync-shared.mjs writes these files and the audit (codex-agents/*) compares them; this
// module has no command line of its own.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// GPT-6.2 Sol is documented for the Codex app and CLI only. GPT-6.1 Sol, at the same credit rate, is
// the fallback if the agents must also run in the IDE extension.
export const CODEX_MODEL = 'gpt-6.2-sol';
// The Copilot effort tiers. Every Claude agent needs an entry.
export const CODEX_EFFORT = {
  'andes-csharp-code-reviewer': 'high',
  'andes-angular-code-reviewer': 'high',
  'andes-github-actions-reviewer': 'high',
  'andes-prd-generator': 'high',
  'andes-ado-backlog-manager': 'medium',
  'andes-se-technical-writer': 'medium',
};
// install-codex-agents.mjs overwrites and removes only files that start with this text. Changing it
// orphans every copy already installed.
export const MANAGED_MARKER = '# andes-managed:';

const norm = (s) => (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s).replace(/\r\n?/g, '\n');
const subdirs = (p) => (existsSync(p) ? readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : []);
const filesIn = (p, suffix) => (existsSync(p) ? readdirSync(p).filter((f) => f.endsWith(suffix)).sort() : []);
const code = (names) => names.map((n) => `\`${n}\``).join(', ');

function parseAgent(text) {
  const m = norm(text).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('no frontmatter');
  const [, fm, body] = m;
  const scalar = (key) => fm.match(new RegExp(`^${key}:[ \\t]*(.+)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2');
  const block = fm.match(/^skills:\n((?:[ \t]+-[ \t]*.+(?:\n|$))+)/m)?.[1] ?? '';
  return {
    name: scalar('name'),
    description: scalar('description'),
    tools: (scalar('tools') ?? '').split(',').map((t) => t.trim()).filter(Boolean),
    skills: block.split('\n').map((l) => l.replace(/^[ \t]+-[ \t]*/, '').trim()).filter(Boolean),
    body: body.trim(),
  };
}

// Codex has no per-agent sandbox or tool grants, so the limits the Claude frontmatter enforces are
// restated as instructions.
function codexNote({ skills, tools }) {
  const mcpTools = tools.filter((t) => t.startsWith('mcp__')).map((t) => t.split('__').at(-1));
  const lines = [];
  if (skills.length) {
    lines.push(`Before anything else, open these installed skills and follow them: ${code(skills)}. They are what the text below calls preloaded.`);
  }
  lines.push('To load a skill, open it from your skill list and read its `SKILL.md`; there is no Skill tool. If a skill is not installed, say so in your report.');
  lines.push('For Read, Glob, and Grep, use shell commands. For WebFetch and WebSearch, use web search.');
  if (mcpTools.length) lines.push(`Of the MCP tools in the session, call only ${code(mcpTools)}.`);
  if (!tools.includes('Edit')) {
    lines.push('The session\'s sandbox does not make you read-only; these instructions do. Never run a command that edits a source file or changes git or GitHub state.');
  }
  lines.push('Never spawn another agent.');
  return ['## Running on Codex', '', 'The instructions after this section are shared with Claude Code. On Codex:', '', ...lines.map((l) => `- ${l}`)].join('\n');
}

/** The TOML for one Claude agent. Throws when the agent cannot be expressed or has no effort entry. */
export function renderCodexAgent(text, sourcePath) {
  const agent = parseAgent(text);
  if (!agent.name || !agent.description) throw new Error('frontmatter lacks a name or description');
  const effort = CODEX_EFFORT[agent.name];
  if (!effort) throw new Error(`no CODEX_EFFORT entry for '${agent.name}' in scripts/build-codex-agents.mjs`);
  const instructions = `${codexNote(agent)}\n\n${agent.body}`;
  // A TOML literal string takes the Markdown unescaped but cannot contain its own delimiter.
  if (instructions.includes("'''")) throw new Error("the body contains ''', which ends a TOML literal string");
  return [
    `${MANAGED_MARKER} installed and refreshed by andes-init, which overwrites local edits.`,
    `# Generated from ${sourcePath} by scripts/sync-shared.mjs.`,
    `name = ${JSON.stringify(agent.name)}`,
    `description = ${JSON.stringify(agent.description.replace(/\bUse PROACTIVELY\b/g, 'Use'))}`,
    `model = ${JSON.stringify(CODEX_MODEL)}`,
    `model_reasoning_effort = ${JSON.stringify(effort)}`,
    `developer_instructions = '''\n${instructions}\n'''`,
    '',
  ].join('\n');
}

/**
 * One entry per Codex agent file that differs from what its Claude agent renders to:
 * { kind: 'missing' | 'drift', plugin, source, dest, content }, { kind: 'extra', plugin, dest }, or
 * { kind: 'invalid', plugin, source, message }. Paths are repo-relative and forward-slashed.
 */
export function compareCodexAgents(root, { plugin } = {}) {
  const diffs = [];
  const names = new Set([...subdirs(join(root, 'claude')), ...subdirs(join(root, 'codex'))]);
  for (const p of [...names].sort()) {
    if (plugin && p !== plugin) continue;
    const extra = new Set(filesIn(join(root, 'codex', p, 'agents'), '.toml'));
    for (const f of filesIn(join(root, 'claude', p, 'agents'), '.md')) {
      const source = `claude/${p}/agents/${f}`;
      const file = f.replace(/\.md$/, '.toml');
      const dest = `codex/${p}/agents/${file}`;
      const present = extra.delete(file);
      let content;
      try { content = renderCodexAgent(readFileSync(join(root, source), 'utf8'), source); } catch (e) {
        diffs.push({ kind: 'invalid', plugin: p, source, message: e.message });
        continue;
      }
      if (!present) diffs.push({ kind: 'missing', plugin: p, source, dest, content });
      else if (norm(readFileSync(join(root, dest), 'utf8')) !== content) diffs.push({ kind: 'drift', plugin: p, source, dest, content });
    }
    for (const f of extra) diffs.push({ kind: 'extra', plugin: p, dest: `codex/${p}/agents/${f}` });
  }
  return diffs;
}
