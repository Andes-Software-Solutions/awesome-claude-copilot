---
name: andes-init
description: "Install or refresh the shared Andes standards in this repository: writes the managed block in the root AGENTS.md (read by Claude Code, GitHub Copilot, and Codex), scaffolds the project's own sections on first install, wires CLAUDE.md and .github/copilot-instructions.md to it, installs the Andes agents on Codex, and offers opt-in settings and cleanup of old drop-in copies. Run on request only."
---

# andes-init

Run only when the user asked for `andes-init` (for example `/andes-core:andes-init` in Claude Code, `/andes-init` in Copilot CLI, or `$andes-core:andes-init` in Codex). Never start it on your own.

Installs the Andes always-on standards into the current repository and keeps them current. Safe to re-run: a second run with nothing new changes nothing.

The template is `assets/agents-block.md` in this skill's own directory (resolve it relative to this `SKILL.md`, not the user's repo); `assets/project-section.md` next to it is the scaffold for the project's own sections. Work from the repository root (`git rev-parse --show-toplevel`). Never touch text outside the `andes` markers, and never delete a file without the user's explicit yes.

## 1. AGENTS.md

Read the template. Then, in the repo root:

- **No `AGENTS.md`** → create it with the template, a blank line, and the contents of `assets/project-section.md` (placeholder sections — About this repository, Layout, Build/test/run, Conventions — that the team fills in; tell the user they are placeholders). Only a first install adds the scaffold.
- **Exactly one `<!-- andes:begin … -->` … `<!-- andes:end -->` pair** → replace everything from the begin marker through the end marker with the template. If it is already identical, report "AGENTS.md is up to date".
- **No markers** → append a blank line and the template to the end of the file.
- **Anything else** (one marker without the other, several pairs, nested markers) → stop, show the user the marker lines found, and ask how to proceed. Do not guess.

## 2. CLAUDE.md and .github/copilot-instructions.md

Both files are a one-line `@AGENTS.md` import, so project-specific text lives in `AGENTS.md` after the andes markers, where every harness reads it.

Claude Code reads `AGENTS.md` natively only when no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` exists — one personal `CLAUDE.local.md` silently turns it off. An `@AGENTS.md` import is immune to that and never loads the file twice. Copilot CLI resolves the same `@` import in `.github/copilot-instructions.md` and drops duplicate copies of identical instructions. Codex reads `AGENTS.md` itself and needs no import file.

- If `CLAUDE.md` or `.claude/CLAUDE.md` exists and neither contains a line that is exactly `@AGENTS.md`, add that line at the top of the one that exists (root first).
- If neither exists, create `CLAUDE.md` containing exactly `@AGENTS.md`.
- If `.github/copilot-instructions.md` is missing, create it containing exactly `@AGENTS.md`.
- If it exists without a line that is exactly `@AGENTS.md`, add that line at the top and keep the rest. If anything else remains in the file, offer to move it into `AGENTS.md` after `<!-- andes:end -->`, so Claude Code sees it too, leaving the file as exactly `@AGENTS.md`. Move only on a yes, and never delete the file.
- If an `AGENTS.override.md` sits next to `AGENTS.md`, tell the user that Codex reads it instead of `AGENTS.md`, so the standards never load there. If `AGENTS.md` is over 30,000 bytes, warn that Codex reads only the first 32 KiB of project instructions unless `project_doc_max_bytes` is raised in its `config.toml`. Change neither file.

## 3. Detect the stacks

From `git ls-files`: `*.csproj` / `*.sln` / `*.slnx` → `andes-dotnet`; `*.razor` → `andes-dotnet-wasm`; `angular.json` → `andes-angular`; `*.tf` → `andes-terraform`; `.github/workflows/*` → `andes-github`; `azure-pipelines.yml` or an existing `## Azure DevOps` section in `AGENTS.md` → `andes-azure-devops` (a hint only — Azure Pipelines does not imply Azure Boards). `andes-core` is always included. Report which plugins match and which of them are not installed. Codex does not install a plugin's dependencies: every plugin needs `andes-core`, and `andes-dotnet-wasm` also needs `andes-dotnet`. `andes-documents` ships for Copilot only and has no file signal. In Copilot, list it as optional (Andes-branded Word, Excel, PowerPoint, and PDF files and the `andes-document-designer` agent; needs Python 3.9+, and Node.js 18+ for Word and PowerPoint), never as matched. In Claude Code and Codex, never list it.

## 4. Opt-in settings

Plugins cannot ship settings, so offer these **one at a time**, show the exact diff, and apply only on a yes. Merge into existing JSON; never drop or reorder existing keys.

1. `.claude/settings.json` — team rollout for Claude Code:
   - `extraKnownMarketplaces.andes`: `{ "source": { "source": "github", "repo": "Andes-Software-Solutions/awesome-claude-copilot" } }`
   - `enabledPlugins`: `"<plugin>@andes": true` for each detected plugin
2. `.claude/settings.json` — `"effortLevel": "xhigh"` (the Andes default; costs more per turn — ask separately).
3. `.gitignore` — a `docs/plans/` line, so the planner's working plans are never committed, and, when `andes-documents` is installed in Copilot, a `docs/generated/` line for the Office and PDF files its skills write and their tooling (`docs/generated/.work/`). Skip a line when the root `.gitignore` already ignores that folder; create the file when it is missing.

Do not offer VS Code settings (`chat.plugins.*`, `chat.useAgentsMdFile`): the agents load in VS Code, but installing and configuring the plugins there is untested.

## 5. Old drop-in copies

Earlier versions of these standards were copied into repositories. Look for, and list with paths:

- `.claude/rules/{csharp,aspnet-rest-apis,azure-functions-csharp,blazor-wasm,csharp-mcp-server,terraform,api-architecture,ui-architecture}.md` and `.github/instructions/<same>.instructions.md`
- `.claude/agents/{csharp-code-reviewer,angular-code-reviewer,github-actions-reviewer,prd-generator,se-technical-writer}.md` and `.github/agents/*.agent.md` for the same roles plus `planner-expert`, `csharp-expert`, `angular-expert`, `full-stack-expert`, `csharp-dotnet-janitor`, `csharp-mcp-expert`
- `.claude/skills/<name>` or `.github/skills/<name>` for any skill an installed Andes plugin also ships
- `microsoft-learn`, `angular-cli`, `context7`, `terraform`, or `azure-devops` servers in `.mcp.json` / `.vscode/mcp.json` (the plugins start their own)
- `microsoft-docs@claude-plugins-official` in `enabledPlugins` (it starts a second Microsoft Learn server)
- `.github/hooks/andes-links.json` and `.github/hooks/andes/check-links.mjs`, the cloud-agent link check earlier versions installed (no longer maintained); never touch other files in `.github/hooks/`

These load the same guidance twice or contradict the plugins. Offer to delete them as one batch; delete only on a yes.

## 6. Codex agents

Only when running in Codex. A Codex plugin cannot register agents, so the agents that `AGENTS.md` names are copied from the installed Andes plugins into the user's own agents folder (`$CODEX_HOME/agents`, by default `~/.codex/agents`), where they serve every repository.

1. Run `scripts/install-codex-agents.mjs --check` from this skill's own directory with `node` (Node.js 18 or later). It writes nothing. Exit 0 means the agents are current: say so and go to the report. Exit 10 means changes are pending. On any other exit code, show the output and go to the report; never copy the files by hand.
2. Show the pending list and ask. On a yes, run the script again without `--check`. The folder is outside the workspace, so Codex asks the user to approve the command.
3. Tell the user to start a new Codex session, because agents load at startup, and to run `andes-init` again after installing, updating, or removing an Andes plugin.

A `keep` line is a file of the same name that Andes did not write. The script never changes it, and Codex uses it in place of the Andes agent until the user renames it.

## 7. Report

End with a short list: files created or changed (name the placeholder sections if you scaffolded them), whether `.github/copilot-instructions.md` was created, given the import, or still holds project text, settings applied or declined, whether `docs/plans/` (and `docs/generated/`, with `andes-documents`) is git-ignored, leftovers kept, on Codex the agents installed, updated, removed, or kept, and plugins still to install (`/plugin install <name>@andes` in Claude Code; `copilot plugin install <name>@andes` in Copilot CLI; `codex plugin add <name>@andes` in Codex).
