# ADR-004: Codex as a Third Harness

**Status**: Accepted. Install and loading verified with Codex CLI 0.179.0; a live session is not yet verified (see [Not verified](#not-verified)). Ships in 1.18.1 (all plugins, lockstep).
**Date**: 2026-12-21
**Extends**: [2026-09-harness-trees.md](2026-09-harness-trees.md) (ADR-003), from two plugin trees to three.

The manifests, `AGENTS.md`, `scripts/build-codex-agents.mjs`, and `scripts/repo-audit.mjs` are the source of truth. If a value here disagrees with a file, trust the file.

## Context

The marketplace served two harnesses (coding assistants that load plugins): Claude Code and GitHub Copilot. OpenAI Codex is now the third. Four Codex behaviors shape the design. They were checked against OpenAI's documentation or the Codex source at tag `rust-v0.179.0`.

- **It would load the Claude tree.** Codex reads `.agents/plugins/marketplace.json` before `.claude-plugin/marketplace.json`. Without the first file it falls back to the second. Copilot CLI and VS Code never read `.agents/plugins/`.
- **Plugins cannot register agents** ([openai/codex#18988](https://github.com/openai/codex/issues/18988) and [#36855](https://github.com/openai/codex/issues/36855), both open when this was researched). Codex loads custom agents only from `~/.codex/agents/` or `<repo>/.codex/agents/`.
- **Plugins cannot declare dependencies.** The manifest format has no field for them.
- **Plugin server arguments get almost no variables.** Codex expands only `${PLUGIN_ROOT}` and `${PLUGIN_DATA}`.

## Decision

### 1. A third tree and marketplace

```text
.agents/plugins/marketplace.json     # Codex only -> ./codex/andes-<name>
codex/andes-<name>/
├── plugin.json                      # Agent Plugins 1.0: the Copilot manifest, plus Codex extensions
├── mcp.json                         # identical to the Copilot one
├── skills/                          # mirror of claude/
└── agents/*.toml                    # generated from the Claude agents
```

The marketplace is named `andes`, like the other two, so `andes-core@andes` resolves on each harness. It lists seven plugins. `andes-documents` stays Copilot-only, because it has not been ported to Codex.

Only `andes-core` adds a Codex extension: `andes-init` is its onboarding skill.

### 2. Agents are generated, then installed per user

`scripts/sync-shared.mjs` renders each Claude agent to a TOML file. The Claude agent is the only source, so the two cannot drift. A new Claude agent needs an entry in the `CODEX_EFFORT` table.

Each plugin carries its TOML files, and `andes-init` copies them to `~/.codex/agents/` (`$CODEX_HOME/agents` when set) after you approve. One install serves every repository. A per-repository install was the alternative; the maintainer chose per-user.

The installer protects files it does not own:

- Every generated file starts with an `# andes-managed:` marker.
- It never overwrites or removes a file without that marker. Such a file is used in place of the Andes agent until you rename it. A broken symbolic link under an agent's name is left alone too.
- It removes a managed agent whose plugin is no longer installed.
- It stops without changing anything when it finds no agents next to it, so a copy run from the wrong tree cannot remove your agents.

### 3. Model and effort

All six agents run on GPT-6.2 Sol (`gpt-6.2-sol`), the maintainer's choice for use in the Codex CLI. OpenAI documents it for the Codex app and CLI, not for the IDE extension. GPT-6.1 Sol has the same credit rate and is documented for all three, so it is the fallback if the agents must also run in the extension. The model is one constant, `CODEX_MODEL`.

| Effort | Agents |
| --- | --- |
| `high` | `andes-csharp-code-reviewer`, `andes-angular-code-reviewer`, `andes-github-actions-reviewer`, `andes-prd-generator` |
| `medium` | `andes-se-technical-writer`, `andes-ado-backlog-manager` |

These are the Copilot effort tiers for the same roles.

### 4. Frontmatter limits become instructions

A Codex agent file cannot set its own sandbox, MCP servers, or tool grants. The generator therefore adds a "Running on Codex" section to each agent's instructions. It tells the agent how to load skills, which MCP tools it may call, never to spawn another agent, and, for agents without an `Edit` tool, to stay read-only.

### 5. `AGENTS.md` asks for the agents

Codex's spawn tool tells the model to leave the agent type out unless it is explicitly asked. The shared block therefore asks for it: spawn by `agent_type`, with `fork_turns: none` and a self-contained task. `fork_turns: none` starts a reviewer without a copy of the whole conversation. The agent's pinned model applies either way.

The sentence sits at the top of the block, not in `## Review loop`, because that section is copied into the Copilot implementers. The block's wording was trimmed to stay within its 700-word budget.

Codex CLI 0.176 and later lists skills by name and path only, without descriptions. The routing table in `AGENTS.md` is what leads Codex to the right skill.

Codex reads `AGENTS.md` natively, up to 32 KiB of project instructions by default, and an `AGENTS.override.md` replaces it. `andes-init` warns about both.

### 6. Azure DevOps is configured in `config.toml`

The plugin's `azure-devops` server receives the literal text `${ADO_ORG}`. `azure-devops-init` gives you an `[mcp_servers.azure-devops]` block for `~/.codex/config.toml`. A server of the same name there replaces the plugin's. The block writes the organization out, limits the server to ten tools, and makes Codex ask before writes.

### 7. No hooks

The Codex CLI shows approval notifications by default, so `codex/` ships no hook and no `scripts/` folder.

### 8. The audit and CI cover the tree

| Area | Fails when |
| --- | --- |
| `codex-agents/*` | A generated agent is missing, differs from its Claude source, has no source, or cannot be rendered |
| `manifests/codex-drift`, `codex-extensions` | A Codex manifest differs from the Copilot one beyond the expected extensions |
| `manifests/marketplace-*` | The Codex marketplace lists other plugins than the Claude one, or an entry lacks its policy or category |
| `mcp/codex-missing`, `codex-drift` | The Codex `mcp.json` is missing or differs from the Copilot one |
| `mirror/*`, `isolation/*` | Both now cover three trees |

Codex has no manifest validator. CI therefore installs every plugin with a pinned Codex CLI, runs the agent installer, renders the model's input with `codex debug prompt-input`, and checks that each agent is named in it.

## Consequences and Limits

**Positive:**

- Codex users get the same skills, agents, and `AGENTS.md` block from one `andes` marketplace.
- Agent text is still written once for Claude Code and Codex.

**Negative:**

- **Reviewers are read-only by instruction, not by sandbox.** For a hard guarantee, run the session in read-only mode.
- **Agents see every tool the session has.** The list of allowed MCP tools is an instruction too.
- **Installed agents go stale.** Run `andes-init` again after updating, adding, or removing a plugin.
- **Removing `andes-core` leaves the agent files.** The installer ships inside it. Delete the files that start with `# andes-managed:` yourself.
- **You install dependencies yourself.** Add `andes-core` first, and `andes-dotnet` before `andes-dotnet-wasm`.
- **Shared skills now exist three times**, and every plugin has three manifests to bump.
- **The CI pin of the Codex CLI is moved by hand.** Dependabot here updates actions, not an `npm install` inside a step.

If OpenAI ships plugin agents, the installer can be dropped. The TOML files already sit in each plugin.

## Alternatives Considered

**Let Codex fall back to the Claude tree.**

- Pros: No third tree.
- Cons: The tree holds Claude-format agents and hooks, which breaks the one-format rule of ADR-003.

**Install agents into each repository.**

- Pros: A team could commit them.
- Cons: Every repository needs its own install and refresh. The maintainer chose per-user.

## Verified

On 2026-12-21 with Codex CLI 0.179.0, a throwaway `CODEX_HOME`, and no sign-in:

- All seven plugins install from a local checkout on Windows and in a Linux container.
- `agents/` reaches the plugin cache.
- The installer creates, leaves unchanged, and removes agents as designed.
- Codex's rendered prompt lists all six agents with the pinned model and effort.
- Skills appear as `andes-core:andes-init` and so on.
- The `config.toml` block replaces the `azure-devops` plugin server.

## Not Verified

- A live session that delegates to an agent and gets a review back.
- Running the agents in the VS Code extension, or in the Codex app.
- Installing from GitHub rather than a local path.
- A connection to Azure DevOps from Codex.
- The new CI step on GitHub. It repeats the install on each pull request the workflow runs for, and had not run when this was written.

## References

- Codex source at the checked tag: <https://github.com/openai/codex/tree/rust-v0.179.0>
- Plugin agents: <https://github.com/openai/codex/issues/18988>, <https://github.com/openai/codex/issues/36855>
