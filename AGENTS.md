<!-- andes:begin v1.18.1 -->
# Andes engineering standards

Shared by Claude Code, GitHub Copilot, and Codex. The `andes-init` skill replaces this block on refresh; put project-specific instructions after the `andes:end` marker. On Codex, this file explicitly asks you to spawn the agents named below by `agent_type`, with `fork_turns: none` and a self-contained task; if one is missing, suggest `andes-init`.

## Communication & comments

- Lead with the answer or the change; no preamble, no restating the request. Don't re-summarize what the user already saw — report only what changed or went wrong. Match length to substance.
- Comment only what code cannot say: why a decision was made, constraints, non-obvious invariants, workarounds with links. Never narrate what code does or what changed. XML doc comments on public APIs are API documentation, not comments.

## Load the standards before you edit

Load the matching skill before writing or reviewing code:

| Working on | Load |
| --- | --- |
| Any `*.cs` | `csharp-standards`, plus `aspnet-rest-apis` (web APIs), `azure-functions-csharp` (Functions), `csharp-mcp-server` (MCP servers), `ef-core` (EF Core; `ef-core-base-entities` / `ef-core-enum-reference-tables` for entities and lookup tables), `csharp-async`, `csharp-docs` (public APIs) as the change needs; `dotnet-api-architecture` when adding, moving, renaming, or registering files, folders, or projects. Non-negotiables: Minimal APIs only (no controllers), FluentValidation only (no DataAnnotations), services query the `DbContext` directly (no repositories), primary constructors, collection expressions, `var`, and the `csharp-standards` file layout |
| .NET tests | `csharp-xunit` — xUnit v3 + NSubstitute only; never FluentAssertions, Shouldly, Moq, NUnit, or MSTest. Test databases: Testcontainers → SQLite in-memory → dedicated test database → EF Core InMemory as a last resort |
| `*.razor`, `*.razor.cs` | `blazor-wasm` |
| Angular code | `angular-standards`; `ngrx-signal-store` for any state; `angular-ui-architecture` when adding, moving, or naming files or wiring layer lint; `angular-developer` references for depth |
| `*.tf` | `terraform-conventions` |
| `.github/workflows/*.yml`, `action.yml` | `github-actions-hardening`, plus `github-actions-efficiency` / `github-actions-runtime-upgrade-conventions` when relevant |
| Microsoft Agent Framework | `microsoft-agent-framework` |

Ground version-specific answers in the installed MCP servers — `microsoft-learn` (.NET, Azure, other Microsoft docs; ships with `andes-core`), `angular-cli` (Angular), `context7` (any other library; ships with `andes-core`), `terraform` (providers, modules) — instead of memory.

## Review loop

After changing code, run the matching reviewer on the diff: `andes-csharp-code-reviewer` (C#, including Blazor), `andes-angular-code-reviewer` (Angular), `andes-github-actions-reviewer` (workflows, composite actions). Terraform has no reviewer — run `terraform fmt -check` and `terraform validate` instead. On Copilot CLI, every subagent (`task`) call also needs `name`, such as `csharp-review-1`.

1. Reviewers report only High and Medium findings plus a verdict. They never edit files or hand work back.
2. The implementer fixes every reported finding, then runs the reviewer once more on only the files changed since round 1.
3. Two rounds maximum. If High findings remain after round 2, stop and report them to the user instead of iterating; list any open Medium findings in the final summary.
4. After a passing verdict (**Approve** or **Approve with changes**), invoke `andes-se-technical-writer` to update `docs/` and add the `CHANGELOG.md` entry — unless your caller said it handles documentation. Only then is the change done; the final summary gives the verdict and the round count.

## Docs, changelog & requirements

- `andes-se-technical-writer` owns `docs/` and the root `CHANGELOG.md` ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/)): one reader-facing entry per PR under `## [Unreleased]` in the matching subsection. Cleanups with no behavior change still get a one-line entry.
- To write a PRD, spec a feature, or break it into epics and user stories, delegate to `andes-prd-generator` (writes `docs/prd/`). If its report starts `PRD-STATUS: NEEDS-INPUT`, show its questions to the user verbatim and re-invoke it with the answers. It creates GitHub issues only after the user explicitly approves. PRDs and the implementation plans under `docs/plans/` get no changelog entry; plans reference story IDs (`US-xxx`). Plans are working files: never commit `docs/plans/`; keep it in `.gitignore`.
- When `andes-azure-devops` is installed, delegate creating, updating, or removing Azure DevOps epics, features, and stories (including from a PRD) to `andes-ado-backlog-manager`. It previews every change and always asks who to assign and which iteration; if its report starts `ADO-STATUS: NEEDS-INPUT` or `ADO-STATUS: NEEDS-SETUP`, show it to the user verbatim and re-invoke it with the answers and the user's explicit approval.
<!-- andes:end -->

## About this repository

This repository is the `andes` plugin marketplace: engineering standards for C#/.NET, Angular, GitHub Actions, and Terraform, plus Azure DevOps backlog management and, for Copilot only, Andes-branded Word, Excel, PowerPoint, and PDF documents, packaged as plugins for Claude Code, GitHub Copilot (Copilot CLI, coding agent, github.com; the agents also load in VS Code, which is unverified), and OpenAI Codex. It holds no application code, only assistant configuration: skills, agents, MCP server declarations, and the always-on block above, which is also what `andes-init` installs in consumer repositories.

## Layout

- `.claude-plugin/marketplace.json` — the Claude Code marketplace. `.github/plugin/marketplace.json` — the Copilot marketplace, which Copilot CLI and VS Code read first. `.agents/plugins/marketplace.json` — the Codex marketplace, which Codex reads before the Claude one. All are named `andes`. The Copilot one lists eight plugins, the Claude and Codex ones seven: `andes-documents` is Copilot-only (`COPILOT_ONLY` in `scripts/sync-shared.mjs`), because Claude Code ships its own document skills and the plugin has not been ported to Codex.
- `claude/andes-<name>/` — what Claude Code loads: `.claude-plugin/plugin.json` (metadata and dependencies, no component keys), `agents/`, `hooks/hooks.json`, `.mcp.json`, and the editing copies of `skills/` and `scripts/`.
- `copilot/andes-<name>/` — what Copilot loads: the Agent Plugins 1.0 root `plugin.json`, `mcp.json`, `com.github.copilot/agents/`, `com.github.copilot/hooks/hooks.json`, and mirrors of `skills/` and `scripts/`. A Copilot-only plugin keeps its only copy of `skills/` here.
- `codex/andes-<name>/` — what Codex loads: the Agent Plugins 1.0 root `plugin.json`, `mcp.json`, a mirror of `skills/`, and `agents/*.toml`, generated from the Claude agents. Codex plugins cannot register agents, so `andes-init` copies these files to `~/.codex/agents/`.
- `claude/andes-core/scripts/` — `notify.mjs`, the script the Claude Code and Copilot notification hooks run (Node built-ins only).
- `claude/andes-core/skills/andes-init/assets/` — `agents-block.md` (the block above) and `project-section.md` (the scaffold for sections like these); the same skill's `scripts/install-codex-agents.mjs` installs the Codex agents.
- `.claude/skills/` — maintainer-only skills `/repo-audit`, `/ngrx-signals-sync`, `/release`; read by Claude Code and Copilot CLI, not shipped in any plugin.
- `scripts/` — `repo-audit.mjs` (structural audit), `check-links.mjs` (the Markdown link checker the audit's `links` check uses), `sync-shared.mjs` (mirrors `skills/` and `scripts/` between the trees and writes the Codex agents), `build-codex-agents.mjs` (renders them; holds the Codex model and effort table), `release.mjs` (release), `upstream-skills.lock.json` (hash pin for the vendored `angular-developer` skill), `tests/` (`node:test` suites for the hook script, the link checker, and the Codex agent generator and installer, run by `run.mjs` once per tree that ships hooks).
- `docs/` — dated design records. `CHANGELOG.md` — Keep a Changelog, rolled by `/release`.
- `.github/workflows/repo-audit.yml` — CI: the audit, `claude plugin validate --strict`, the script tests, and a real install of the Codex plugins on every PR.
- `.mcp.json` — the MCP servers maintainers query for current docs and backlog data: `microsoft-learn`, `angular-cli`, `context7`, `azure-devops` (needs `ADO_ORG` and `az login`), and `terraform` (needs Docker). Each entry is a verbatim copy of the plugin that ships it; the audit fails on drift (`mcp/root-drift`).

## Working conventions

- This repository builds the marketplace and is maintained with Claude Code. It never registers the `andes` marketplace or enables its plugins in `.claude/settings.json` (`registry/self-install`); load live plugin files with `--plugin-dir` instead (Commands). Ground skill and agent changes in the root `.mcp.json` servers, not in memory. Change a server's pin in its plugin first, then copy the entry into `.mcp.json`.
- Each harness loads only its own tree. VS Code hands one plugin folder to several harnesses, so no folder holds both formats (`isolation/*`; `docs/2026-09-harness-trees.md`, `docs/2026-12-codex-harness.md`). Never add a root `marketplace.json` or `.plugin/marketplace.json`: Copilot would read it before its own.
- Edit skills and hook scripts under `claude/`, then run `node scripts/sync-shared.mjs`; the copies under `copilot/` and `codex/` must match (`mirror/*`; Codex carries no `scripts/`). Agents are never mirrored: the Copilot ones are written by hand, and the Codex ones are generated by the same command, so never edit `codex/*/agents/` (`codex-agents/*`). A new Claude agent needs a `CODEX_EFFORT` entry. A Copilot-only plugin (`andes-documents`) is edited in place under `copilot/` and never synced; its agents are listed in `copilotOnlyAgents`.
- A Claude agent and its Copilot twin change together; their descriptions match apart from the word PROACTIVELY. Copilot agents declare no `target`, so they load in both VS Code and `github-copilot`; they pin `model` as a `modelParity` pair, CLI slug first and VS Code display name second (`[claude-sonnet-5.5, Claude Sonnet 5.5 (copilot)]`), pin `reasoning-effort` to the `copilotEffort` table in `scripts/repo-audit.mjs`, use only the plain tool aliases and exact `server/tool` MCP grants, and carry no `argument-hint` or `vscode/*` tools. Only `andes-planner-expert` declares `handoffs`: VS Code Local sessions show them as buttons, and every other surface ignores them.
- All plugins share one version (`manifests/version-lockstep`). When any plugin changes, bump `version` in all three manifests (`claude/<name>/.claude-plugin/plugin.json`, `copilot/<name>/plugin.json`, `codex/<name>/plugin.json`; a Copilot-only plugin has only the second) of every plugin, changed or not — installs are cached by version — and set the block's `<!-- andes:begin vX.Y.Z -->` marker to the same version (`memory/block-version`). CI enforces the bump with `--base`.
- Edit the block in `agents-block.md`, sync, then copy it verbatim between the markers above. Its `## Review loop` section is also copied verbatim into the Copilot implementer agents, so Codex instructions stay out of it. A Codex manifest is its Copilot twin plus `codexExtensions` (`manifests/codex-drift`).
- Never edit any copy of `angular-developer` (vendored upstream, hash-pinned). Refresh `ngrx-signal-store` with `/ngrx-signals-sync`.
- andes-core's `andes-brand` skill owns the Andes logo files (`assets/logo/`) and `assets/brand.json`, for every harness. The `andes-documents` skills (under `copilot/andes-documents/skills/`) each carry copies of them, and `andes-docx`, `andes-xlsx`, and `andes-pptx` each carry `scripts/office_pkg.py` and `scripts/office_render.py`, because a skill's scripts read only their own folder (`sharedSkillFiles`). Edit one copy, copy it over the others, then sync (`skills/shared-drift`); `skills/brand-contrast` checks every declared color pair against WCAG. The skills are original work: never copy from Anthropic's proprietary document skills. Never modify the bundled OFL fonts in `andes-pdf/assets/fonts/`. The logo files are derived from the organization avatar; replace them only with official artwork under the same names.
- No skill sets `disable-model-invocation: true` — it makes the skill unreachable on Copilot CLI (github/copilot-cli#4438); skills guard in their body instead.
- MCP servers are declared once per tree (`claude/<name>/.mcp.json`, `copilot/<name>/mcp.json`, and an identical `codex/<name>/mcp.json`) with the same entries; Claude tool names carry the plugin that ships the server (`mcp__plugin_andes-core_context7__query-docs`).
- Hooks are declared once per tree that ships them; Codex ships none, because its CLI notifies on its own: `claude/andes-core/hooks/hooks.json` and `copilot/andes-core/com.github.copilot/hooks/hooks.json` run the same `scripts/*.mjs` for the one event pair, `Notification`/`notification` (`hooks/harness-drift`), and each passes its own `--harness` value. A hook script imports only `node:` built-ins, prints nothing on a Copilot `notification`, and exits 0 on its own errors.

## Commands

- `/repo-audit` — run before committing (`node scripts/repo-audit.mjs` plus `claude plugin validate .`); report-only unless `--fix`. Never commits.
- `node scripts/sync-shared.mjs` — mirror `skills/` and `scripts/` from `claude/` to `copilot/` and `codex/`, and regenerate the Codex agents; `--check` only reports, `--from=copilot` copies from that tree instead.
- `node scripts/tests/run.mjs` — the script tests, once per tree that ships hooks.
- `/ngrx-signals-sync` — check the upstream NgRx docs and refresh the skill; leaves the diff for review.
- `/release <major|minor|patch>` — from a clean `main`: rolls `[Unreleased]`, tags `vX.Y.Z`, pushes, and publishes the GitHub Release. The only command that commits, and only after you confirm its dry run.
- Develop against live files with `claude --plugin-dir claude` (every plugin) or `claude --plugin-dir claude/andes-core --plugin-dir claude/andes-<name>`; a plugin loaded without its dependencies is skipped silently.
