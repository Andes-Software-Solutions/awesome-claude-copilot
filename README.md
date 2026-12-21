# awesome-claude-copilot

[![Claude Code](https://img.shields.io/badge/Claude_Code-config-d97757?logo=claude&logoColor=white)](https://code.claude.com)
[![GitHub Copilot](https://img.shields.io/badge/GitHub_Copilot-config-8957e5?logo=githubcopilot&logoColor=white)](https://github.com/features/copilot)
[![OpenAI Codex](https://img.shields.io/badge/OpenAI_Codex-config-10a37f)](https://developers.openai.com/codex)
[![.NET](https://img.shields.io/badge/.NET-C%23_14-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com)
[![Angular](https://img.shields.io/badge/Angular-NgRx_Signals-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/Andes-Software-Solutions/awesome-claude-copilot/pulls)

This repository is the **`andes` plugin marketplace**. It packages engineering standards for C#/.NET, Angular, GitHub Actions, and Terraform, plus Azure DevOps backlog management and Andes-branded Word, Excel, PowerPoint, and PDF documents, as plugins for [Claude Code](https://code.claude.com), [GitHub Copilot](https://github.com/features/copilot) (Copilot CLI, Copilot coding agent, github.com, and VS Code), and [OpenAI Codex](https://developers.openai.com/codex). The documents plugin is for Copilot only. A harness is the coding assistant that loads a plugin. Each plugin ships once per harness, under `claude/`, `copilot/`, and `codex/`, so each harness loads only its own files. You install only the stacks you use, and updates arrive through the marketplace instead of by re-copying files.

It contains no application code, only assistant configuration: skills, agents, MCP servers, hooks, and a shared `AGENTS.md` block.

How it fits together:

- **A short always-on block.** An `AGENTS.md` block of 700 words, installed by `andes-init`, is the only standards text loaded every session. Every harness reads it. On a first install `andes-init` also scaffolds the project's own sections after it.
- **Standards load on demand.** The detailed standards are skills. A file-type → skill routing table in `AGENTS.md` tells the model which ones to load.
- **Reviewers only report.** They report High and Medium findings with a verdict. The review loop is capped at two rounds, and then the technical writer documents the change.
- **MCP servers ship with their plugin.** Each server is pinned (or floats on `@latest` by design) and scoped, on Claude Code and Copilot every agent is granted exact tools, and the audit checks that each research agent holds the grants it needs.

> **Breaking change (2026-09):** this replaces the old `.claude/` + `.github/` drop-in trees. See [Migrating from the drop-in trees](#migrating-from-the-drop-in-trees). The design record is [docs/2026-09-plugin-architecture.md](docs/2026-09-plugin-architecture.md).

---

## Plugins

| Plugin | Ships | Depends on |
| --- | --- | --- |
| `andes-core` | **Skills:** `andes-init`, `andes-scaffold`, `prd`, `technical-writing`, `microsoft-docs`, `andes-brand` (the Andes logo files, palette, and placement rules)<br>**Agents:** `andes-prd-generator`, `andes-se-technical-writer`<br>**Copilot-only agents:** `andes-orchestrator`, `andes-planner-expert`, `andes-full-stack-expert`<br>**MCP:** `context7`, `microsoft-learn`<br>**Hooks** (Claude Code and Copilot): desktop notification when the agent needs you (see [Hooks](#hooks)) | — |
| `andes-dotnet` | **Skills:** `csharp-standards`, `dotnet-api-architecture`, `aspnet-rest-apis`, `azure-functions-csharp`, `csharp-mcp-server`, `csharp-async`, `csharp-docs`, `csharp-xunit`, `ef-core`, `ef-core-base-entities`, `ef-core-enum-reference-tables`, `microsoft-agent-framework`<br>**Agents:** `andes-csharp-code-reviewer`<br>**Copilot-only agents:** `andes-csharp-expert`, `andes-csharp-dotnet-janitor` | `andes-core` |
| `andes-dotnet-wasm` | **Skills:** `blazor-wasm` (standalone Blazor WebAssembly, .NET 10) | `andes-core`, `andes-dotnet` |
| `andes-angular` | **Skills:** `angular-standards`, `angular-ui-architecture`, `ngrx-signal-store`, `angular-developer` (official Angular team skill, vendored)<br>**Agents:** `andes-angular-code-reviewer`<br>**Copilot-only agents:** `andes-angular-expert`<br>**MCP:** `angular-cli` | `andes-core` |
| `andes-github` | **Skills:** `github-actions-hardening`, `github-actions-efficiency`, `github-actions-runtime-upgrade-conventions`<br>**Agents:** `andes-github-actions-reviewer` | `andes-core` |
| `andes-terraform` | **Skills:** `terraform-conventions`<br>**MCP:** `terraform` | `andes-core` |
| `andes-azure-devops` | **Skills:** `azure-devops-init`<br>**Agents:** `andes-ado-backlog-manager`<br>**MCP:** `azure-devops` | `andes-core` |
| `andes-documents` (Copilot only) | **Skills:** `andes-docx`, `andes-xlsx`, `andes-pptx`, `andes-pdf` (Andes-branded Word, Excel, PowerPoint, and PDF files; see [Office and PDF documents](#office-and-pdf-documents))<br>**Copilot-only agents:** `andes-document-designer` | `andes-core` |

Claude Code installs dependencies automatically. On Copilot and Codex, install them yourself (see [Install](#install)).

When you run `andes-init`, it reports which plugins match your repository (for example, `*.csproj` suggests `andes-dotnet` and `angular.json` suggests `andes-angular`) and which of those are not installed yet. `andes-documents` has no file signal, so on Copilot `andes-init` lists it as optional; on Claude Code and Codex it never suggests it.

---

## Install

### Claude Code

```text
/plugin marketplace add Andes-Software-Solutions/awesome-claude-copilot
/plugin install andes-dotnet@andes
/andes-core:andes-init
```

Install each stack plugin you need. Its dependencies install with it, so `andes-dotnet` brings in `andes-core`. Then run `andes-init` once per repository. It asks before it changes anything except the `andes` block and the `@AGENTS.md` imports:

1. **`AGENTS.md`.** Writes or refreshes the managed block between `<!-- andes:begin … -->` and `<!-- andes:end -->`. Text outside the markers is never touched. When it creates the file, it also appends placeholder sections (About this repository, Layout, Build/test/run, Conventions) for the team to fill in.
2. **`CLAUDE.md` and `.github/copilot-instructions.md`.** Adds an `@AGENTS.md` import to each, or creates the file with just that line, so project-specific text lives only in `AGENTS.md`. The import matters: a `CLAUDE.local.md` silently turns off Claude Code's native `AGENTS.md` loading, and the import still works when one exists. Copilot CLI resolves the same import and drops duplicate copies. If `.github/copilot-instructions.md` already holds other text, `andes-init` offers to move it into `AGENTS.md`.
3. **Opt-in settings**, offered one at a time, each shown as a diff first:
   - the `andes` marketplace and `enabledPlugins` for a team rollout
   - `"effortLevel": "xhigh"`
   - a `docs/plans/` line in `.gitignore`, and a `docs/generated/` line when `andes-documents` is installed in Copilot
4. **Cleanup.** Offers to delete old drop-in copies, including the cloud-agent link check (`.github/hooks/andes-links.json`, `.github/hooks/andes/check-links.mjs`) that earlier versions installed.

Re-run `andes-init` after you update the plugins. A run with nothing new changes nothing. Plugin agents appear as `andes-<plugin>:andes-<role>`, for example `andes-dotnet:andes-csharp-code-reviewer`. Verified with Claude Code 2.1.283.

**Azure DevOps.** After installing `andes-azure-devops`, set `ADO_ORG` to your organization name in the environment that starts Claude Code, run `az login`, restart, then run `/andes-azure-devops:azure-devops-init` once per repository. It records the project, team, area path, process, iteration root, and assignable people in `AGENTS.md`; `andes-ado-backlog-manager` refuses to write until that section exists. Copilot CLI does not expand `${ADO_ORG}` in a plugin server's arguments, so on Copilot CLI register the server once with the organization written out: `azure-devops-init` gives you the `copilot mcp add azure-devops …` command. Codex does not expand it either. There, run `$andes-azure-devops:azure-devops-init`: it gives you an `[mcp_servers.azure-devops]` block for `~/.codex/config.toml` that replaces the plugin's server, limits it to ten tools, and asks before writes. A connection to Azure DevOps from Codex is not yet verified.

### Office and PDF documents

`andes-documents` creates, edits, and reads Word, Excel, PowerPoint, and PDF files styled with the Andes palette (sampled from the logo) and fonts. It ships for GitHub Copilot only: Claude Code has its own built-in document skills, the plugin has not been ported to Codex, and it is in neither of their marketplaces. The skills are original work, written from the public documentation of the libraries they use. They do not copy Claude's built-in document skills, whose license forbids redistribution.

**The logo, in every format.** The logo files live in andes-core's `andes-brand` skill, so every harness has them, along with the palette and the placement rules. On Claude Code, `andes-brand` guides the built-in document skills. Each `andes-documents` skill carries a copy that the audit keeps identical, because a skill's scripts read only their own folder. The helpers place the logo for you:

- Word: the full logo on the title page and the mark in every page header.
- PDF: the full logo on the cover and the mark in the running header.
- Excel: the mark above every report sheet's title, or an About sheet with the full logo for workbooks of data exports.
- PowerPoint: the logo on the four Andes masters, so every slide carries it.

The files are derived from the 460-pixel organization avatar. Replacing them with official artwork under the same names needs no code change.

**Decks.** The helpers add agenda, stat, comparison, process, image, and quote layouts. `writeDeck` refuses to write while a slide breaks the brand rules: too many bullets, overflow, text under 12 pt, missing alt text, or three bullet slides in a row.

**`andes-document-designer`** is a Copilot agent (Claude Haiku 5.5, high reasoning effort) for all four formats. It turns a brief into a structure, builds the file with the matching skill, renders every page or slide (`office_render.py` through LibreOffice for Office files, `pdf_tools.py render` for PDFs), looks at each one, and fixes what it finds before handing over.

| Skill | Builds with | Reads and edits with |
| --- | --- | --- |
| `andes-docx` | `docx` (npm) | python-docx |
| `andes-xlsx` | openpyxl | openpyxl |
| `andes-pptx` | PptxGenJS (npm) | python-pptx |
| `andes-pdf` | ReportLab, with Montserrat and Inter embedded | pypdf, pdfplumber |

**Python is required** on the machine that runs Claude Code or Copilot, for every document skill. Node.js is needed only to create Word and PowerPoint files. The skills check both first. If one is missing, they stop and print the install command rather than installing a runtime themselves:

| Runtime | Needed by | Windows | macOS | Linux |
| --- | --- | --- | --- | --- |
| Python 3.9+ (with `venv` and `pip`) | all four skills | `winget install Python.Python.3.12`, or python.org with "Add python.exe to PATH" ticked | `brew install python` | `sudo apt install python3 python3-venv` |
| Node.js 18+ | `andes-docx`, `andes-pptx` (creating files) | `winget install OpenJS.NodeJS.LTS` | `brew install node` | distribution package or nodejs.org |
| LibreOffice, poppler | page and slide previews for the visual review (`office_render.py`); without them, the checks are structural only | `winget install TheDocumentFoundation.LibreOffice`; poppler | `brew install --cask libreoffice poppler` | `sudo apt install libreoffice poppler-utils` |

Everything the skills write stays in one git-ignored folder at the repository root:

```text
docs/generated/
├── docx/2026-10-14-q3-report.docx       # <format>/<yyyy-mm-dd>-<slug>.<ext>, numbered instead of overwritten
├── xlsx/  pptx/  pdf/
└── .work/                               # build scripts, .venv/, node_modules/
```

Each skill starts by running its `workspace.py`, which resolves these paths and adds `docs/generated/` to `.gitignore` if it is missing, saying so when it does. `andes-init` also offers that line. Python and npm packages are installed only after you approve, into `docs/generated/.work/` and never globally. That folder persists, so packages install once per repository. A path you name yourself always wins. Without LibreOffice, the skills check their output structurally, which covers the package structure, the colors used, the outline, and accessibility flags such as missing alt text or skipped heading levels, but they cannot show a picture of the page. Office files use Arial and Calibri, which recipients already have, and PDFs embed the brand fonts.

### GitHub Copilot CLI

These commands follow GitHub's Copilot CLI plugin docs. They have **not yet been verified end to end** with these plugins; see the [client checks](docs/2026-09-harness-trees.md#client-checks). Copilot reads its own marketplace file, `.github/plugin/marketplace.json`, and its own plugin tree, `copilot/`. The agents need Copilot CLI 1.0.94 or later: `andes-se-technical-writer` pins Claude Haiku 5.5, which that release added, and the CLI fails a dispatch whose model it does not know.

```shell
copilot plugin marketplace add Andes-Software-Solutions/awesome-claude-copilot
copilot plugin install andes-core@andes
copilot plugin install andes-dotnet@andes
```

On Copilot, the plugins use the Agent Plugins 1.0 format, which has no `dependencies` field. That means you install dependencies yourself: always install `andes-core`, and install `andes-dotnet` before `andes-dotnet-wasm`. Then run the `andes-init` skill (`/andes-init`). The files it writes serve every harness, so you can also run it once from Claude Code. Codex users still run it in Codex, to install the agents. Whether Copilot CLI expands `${ADO_ORG}` in a plugin's `mcp.json` is not yet verified; `azure-devops-init` explains the manual registration fallback.

The Copilot agents declare no `target`, which GitHub defines as both environments: `github-copilot` (Copilot CLI, the Copilot coding agent, github.com) and `vscode`.

### VS Code (local Copilot): unverified

The agents load in VS Code 1.133 or later because they declare no `target`. They keep one frontmatter shape for every surface: plain tool aliases, exact `server/tool` MCP grants, and no VS Code tools (`vscode/askQuestions`, `vscode/memory`). The one exception is `andes-planner-expert`. It declares handoff buttons, which in a VS Code Local session pass the approved plan to its implementer. Copilot CLI and the cloud agent ignore the buttons. `andes-orchestrator`'s full-stack route nests subagents two deep, which VS Code Local allows only with the `chat.subagents.allowInvocationsFromSubagents` setting. Nothing else has been verified in VS Code: installing the plugins, loading their skills, and starting their MCP servers are untested there. `andes-init` does not write VS Code settings, and the maintainer commands are skills rather than VS Code prompt files.

### OpenAI Codex

Codex reads its own marketplace file, `.agents/plugins/marketplace.json`, and its own plugin tree, `codex/`.

```shell
codex plugin marketplace add Andes-Software-Solutions/awesome-claude-copilot
codex plugin add andes-core@andes
codex plugin add andes-dotnet@andes
```

Add each stack plugin you need. Every plugin except `andes-documents` is available. The plugin format has no `dependencies` field, so install `andes-core` first, and `andes-dotnet` before `andes-dotnet-wasm`.

Then set up each repository:

1. Start a session in it and run `$andes-core:andes-init`.
2. Approve the agent install.
3. Start a new session. Agents load at startup.

**Why the agent step.** A Codex plugin cannot register agents (helpers that take on one job, such as a code review). `andes-init` copies them from the installed plugins to `~/.codex/agents/` (`$CODEX_HOME/agents` when set), where they serve every repository. The installer needs Node.js 18 or later, and it only overwrites or removes files that start with `# andes-managed:`.

- **Run `andes-init` again** after you add, update, or remove an Andes plugin.
- **If you remove `andes-core`**, delete those agent files yourself, because the installer goes with it.

**What differs on Codex:**

- **Reviewers are read-only by instruction, not by sandbox.** A Codex agent file cannot set its own sandbox, MCP servers, or tool grants, and agents see every tool the session has. For a hard guarantee, run the session in read-only mode.
- **Codex must be able to read the whole `AGENTS.md`.** An `AGENTS.override.md` replaces it, and Codex reads only 32 KiB of project instructions by default. `andes-init` warns about both.
- **No notification hook.** The Codex CLI shows approval notifications by default.

**Verification status.** With Codex CLI 0.179.0 and no sign-in, the plugins and agents installed from a local checkout, and Codex listed them. Not yet verified: a live session that delegates to an agent, installing from GitHub, and the VS Code extension. See [docs/2026-12-codex-harness.md](docs/2026-12-codex-harness.md).

---

## Agents

In Claude Code and Codex, the main session writes the code and delegates review, docs, and PRDs to agents. Copilot also has implementer agents.

| Agent | Plugin | Claude Code | Copilot | Codex | Role |
| --- | --- | --- | --- | --- | --- |
| `andes-csharp-code-reviewer` | `andes-dotnet` | yes | yes | yes | Report-only C#/.NET review, including Blazor |
| `andes-angular-code-reviewer` | `andes-angular` | yes | yes | yes | Report-only Angular and NgRx review |
| `andes-github-actions-reviewer` | `andes-github` | yes | yes | yes | Report-only workflow review: security, efficiency, runtime currency |
| `andes-prd-generator` | `andes-core` | yes | yes | yes | Writes PRDs under `docs/prd/` with the `PRD-STATUS` report contract on every harness; creates GitHub issues only after you approve |
| `andes-se-technical-writer` | `andes-core` | yes | yes | yes | Writes `docs/` and owns `CHANGELOG.md` |
| `andes-ado-backlog-manager` | `andes-azure-devops` | yes | yes | yes | Creates, updates, and removes (State = Removed) Epics, Features, and User Stories in Azure DevOps, also from a PRD; previews first with the `ADO-STATUS` contract and always asks for assignee and iteration |
| `andes-orchestrator` | `andes-core` | — | yes | — | Session entry point: plans every request through `andes-planner-expert`, stops for your approval, dispatches the plan's implementer, checks the review verdict and docs, and reports. Delegates only; select it with `/agent andes-orchestrator` |
| `andes-planner-expert` | `andes-core` | — | yes | — | Researches and plans; invokes `andes-prd-generator` first when a feature needs requirements; writes the plan to `docs/plans/` (untracked) and names the implementer to run next (handoff buttons in VS Code) |
| `andes-full-stack-expert` | `andes-core` | — | yes | — | Writes the API contract, delegates the back end and front end in parallel, documents once. Needs `andes-dotnet` and `andes-angular` |
| `andes-csharp-expert` | `andes-dotnet` | — | yes | — | Implements C#/.NET code: APIs, Functions, MCP servers, Blazor, EF Core |
| `andes-csharp-dotnet-janitor` | `andes-dotnet` | — | yes | — | Cleanup and modernization in small, tested batches |
| `andes-angular-expert` | `andes-angular` | — | yes | — | Implements Angular code: components, signals, forms, routing, Signal Store |
| `andes-document-designer` | `andes-documents` | — | yes | — | Builds Andes-branded Word, Excel, PowerPoint, and PDF files from a brief: structure, layouts, the logo in every format, and a rendered review of every page or slide |

The simplest Copilot flow is `andes-orchestrator`: it runs the planner, waits for your approval, then runs the implementer, whose loop runs the reviewer and `andes-se-technical-writer`. Each run adds one Claude Opus 5.5 hop at `high` effort, so it consumes more AI Credits than driving the agents yourself. Without it, the flow is `andes-planner-expert` (which invokes `andes-prd-generator` when a feature has no PRD and its requirements are unclear) → implementer → reviewer → `andes-se-technical-writer`. You can also run `andes-prd-generator` directly. The PRD generator never invokes the planner. Plans live under `docs/plans/`, are never committed (`andes-init` offers the `.gitignore` line), and, like PRDs, get no changelog entry.

Every research and implementer agent is granted exact MCP tools for its stack — `microsoft-learn` for .NET, Azure, and other Microsoft docs, `angular-cli` for Angular, `context7` for any other library; `microsoft-learn` and `context7` ship with `andes-core` — and the repo audit fails if a required grant is missing. Codex has no per-agent grants, so there each agent's instructions name the tools it may call.

Models and reasoning effort:

- **Claude.** The three reviewers run on Opus; `andes-prd-generator`, `andes-se-technical-writer`, and `andes-ado-backlog-manager` run on Sonnet. Every agent uses `effort: high`.
- **Codex.** All six agents run on GPT-6.2 Sol (`gpt-6.2-sol`), which OpenAI documents for the Codex app and CLI, not for the IDE extension. The three reviewers and `andes-prd-generator` use `high` reasoning effort; `andes-se-technical-writer` and `andes-ado-backlog-manager` use `medium`. The values live in `scripts/build-codex-agents.mjs`.
- **Copilot.** Agents run on Claude Sonnet 5.5. `andes-orchestrator`, `andes-planner-expert`, and `andes-full-stack-expert` run on Claude Opus 5.5. `andes-se-technical-writer` and `andes-document-designer` run on Claude Haiku 5.5 to save cost.
- **Copilot reasoning effort.** Each agent pins `reasoning-effort`, tiered by role because a higher level consumes more AI Credits. The three reviewers, the implementers, `andes-csharp-dotnet-janitor`, `andes-full-stack-expert`, `andes-prd-generator`, `andes-orchestrator`, `andes-planner-expert`, and `andes-document-designer` use `high`. `andes-ado-backlog-manager` and `andes-se-technical-writer` use `medium`. The key needs Copilot CLI 1.0.88 or later and must be spelled `reasoning-effort`; the `reasoningEffort` spelling in the CLI reference is not applied ([github/copilot-cli#4963](https://github.com/github/copilot-cli/issues/4963)). An explicit `--reasoning-effort` flag overrides it. Whether the Copilot coding agent reads the key is unverified.

---

## Review loop

After a code change, the implementer runs the matching reviewer on the diff:

| Change | Reviewer |
| --- | --- |
| C#, including Blazor | `andes-csharp-code-reviewer` |
| Angular | `andes-angular-code-reviewer` |
| Workflows and composite actions | `andes-github-actions-reviewer` |
| Terraform | No reviewer. Run `terraform fmt -check` and `terraform validate` |

The loop works like this:

1. **Report.** Reviewers report only **High** and **Medium** findings, plus a verdict. They never edit files and never hand work back. On Codex, only their instructions enforce this.
2. **Fix and re-review.** The implementer fixes every finding, then reruns the reviewer once, on only the files changed since round 1.
3. **Stop after two rounds.** If High findings remain after round 2, the implementer stops and reports them to you. Open Medium findings go in the final summary.
4. **Document.** After a passing verdict (**Approve** or **Approve with changes**), `andes-se-technical-writer` updates `docs/` and adds the `CHANGELOG.md` entry. Only then is the change done. The final summary gives the verdict and the round count.

`andes-full-stack-expert` counts rounds per side, so neither the back end nor the front end gets more than two. `andes-csharp-dotnet-janitor` reviews each batch and calls the writer once at the end. The loop text lives in `AGENTS.md`. It is also copied word for word into the Copilot implementers, because Copilot subagents do not receive `AGENTS.md`. `andes-planner-expert` repeats this definition of done in every next-step prompt and handoff. On Copilot CLI, every subagent call must pass `name` ([docs/2026-10-copilot-subagent-name-and-done.md](docs/2026-10-copilot-subagent-name-and-done.md)).

---

## Testing policy (.NET)

- **Libraries.** Use xUnit v3 (latest, on Microsoft Testing Platform: `dotnet new xunit3`) with xUnit's `Assert`, and NSubstitute for test doubles. Never use FluentAssertions, AwesomeAssertions, Shouldly, Moq, FakeItEasy, NUnit, or MSTest.
- **Layout.** Two test projects per solution under `test/`, `<Root>.Unit.Test` and `<Root>.Integration.Test`, with folders mirroring the source projects and `TestInfrastructure/` at each root (`dotnet-api-architecture`).
- **Test databases.** Try these in order:
  1. Testcontainers
  2. SQLite in-memory
  3. A dedicated physical test database
  4. EF Core InMemory, only as a last resort
- **Existing suites.** New tests follow the policy, and no banned package gets added. Existing tests are migrated only when you ask.

The policy lives in `csharp-xunit`, `csharp-standards`, and `ef-core`. `andes-csharp-code-reviewer` enforces it, and the repo audit fails if any plugin text recommends a banned library.

---

## C# non-negotiables

These apply to every new or changed C# file. Existing code is migrated only when you ask.

- **Minimal APIs only.** No MVC controllers, no `[ApiController]`, no `AddControllers()`. Endpoint groups per resource, `TypedResults`, endpoint filters (`aspnet-rest-apis`).
- **FluentValidation only.** One `AbstractValidator<T>` per request type, run from a shared endpoint filter. No DataAnnotations, no `AddValidation()`, not in Blazor forms either.
- **File layout.** Fields and properties, then interface implementations, then `#region Private methods`, `#region Public static methods`, and `#region Logging` (the `[LoggerMessage]` methods), in that order and always last (`csharp-standards`).
- **Primary constructors**, **collection expressions**, and **`var`** wherever the initializer has a type; logging only through `[LoggerMessage]` source-generated methods.
- **No repository layer.** Services inject the `DbContext` and query it; `Add` / `AddRange`, never `AddAsync`; writes go on the `DbContext` (`_ctx.Add(product)`), never a DbSet (`dotnet-api-architecture`, `ef-core`).
- **Retry on failure.** Every relational `DbContext` registers with `EnableRetryOnFailure()`, and explicit transactions run inside the execution strategy (`ef-core`).
- **One exception handler.** `GlobalExceptionHandler` turns every exception into Problem Details, with no exception detail in a 5xx (`aspnet-rest-apis`).

`andes-csharp-code-reviewer` reports new controllers, DataAnnotations, or exception detail in a 5xx body as High. It reports layout, `var`, logging, repository, `AddAsync`, DbSet-write, and extra-handler violations as Medium. The repo audit (`csharp-policy`) fails if any plugin text recommends controllers, DataAnnotations, repositories, `AddAsync`, or writes through a DbSet.

---

## MCP servers and tool scoping

| Server | Plugin | Launch | Why it is configured this way |
| --- | --- | --- | --- |
| `microsoft-learn` | `andes-core` | HTTP `https://learn.microsoft.com/api/mcp` | Grounds .NET, Azure, and other Microsoft answers in official docs. Ships with `andes-core` so every stack (Terraform `azurerm`, GitHub, Azure DevOps) can use it |
| `context7` | `andes-core` | HTTP `https://mcp.context7.com/mcp` | Remote and anonymous (no API key; anonymous rate limit). Ships with `andes-core` so every research agent can ground any other library's docs |
| `angular-cli` | `andes-angular` | `npx -y @angular/cli@latest mcp --read-only` | Floats on `@latest` on purpose, so the MCP tool set tracks the current CLI. `--read-only` drops `run_target`, `devserver.start`, and `devserver.stop` |
| `terraform` | `andes-terraform` | `docker run -i --rm hashicorp/terraform-mcp-server:1.3.0 --toolsets=registry` | Pinned image, public-registry toolset only. Requires Docker |
| `azure-devops` | `andes-azure-devops` | `npx -y @azure-devops/mcp@latest ${ADO_ORG} -d core work work-items --authentication azcli` | Floats on `@latest`, so the tool set tracks the current server. Only the `core`, `work`, and `work-items` domains (no test plans, repositories, pipelines, wiki, or search). Organization from `ADO_ORG`; authentication is your `az login` session. Requires Node.js 20+ and the Azure CLI |

Each plugin declares its servers once per harness tree, with the same entries:

- `claude/<plugin>/.mcp.json` for Claude Code.
- `copilot/<plugin>/mcp.json` for Copilot, in Agent Plugins format. There, the remote servers (`microsoft-learn`, `context7`) use `type: streamable-http`.
- `codex/<plugin>/mcp.json` for Codex, identical to the Copilot file.

The repo audit fails if they drift (URL, command, args, headers, or env), and if a Claude tool name credits the wrong plugin for a server (`mcp__plugin_andes-core_context7__query-docs`, never `andes-dotnet`).

Tool scoping:

- **Exact grants.** Every Claude Code and Copilot agent lists exact MCP tools, never a whole server. Codex agents get the list as an instruction.
  - Claude tool names look like `mcp__plugin_andes-angular_angular-cli__get_best_practices`.
  - Copilot tool names look like `angular-cli/get_best_practices`.
- **Unknown names are ignored.** So the `angular-cli` tools granted to `andes-planner-expert` are harmless when `andes-angular` is not installed.
- **`ai_tutor`.** The Angular CLI server has no flag to remove its `ai_tutor` tool. Agents grant exact tools, so none sees it, and the audit fails on any `ai_tutor` grant.
- **Node version.** Angular CLI 22.2 requires Node ≥ 22.22.3.
- **No delete.** The Azure DevOps server has no delete tool. `andes-ado-backlog-manager` sets `System.State` to `Removed`, which hides the item from every backlog and board; the Basic process has no such state.

---

## Hooks

`andes-core` ships one hook for Claude Code and Copilot. Codex gets none: its CLI shows approval notifications by default. The hook runs a Node script, so it needs **Node.js 18 or later on `PATH`** wherever Claude Code or Copilot runs.

| When | Claude Code | Copilot CLI | What happens |
| --- | --- | --- | --- |
| The agent needs permission or input | `Notification` | `notification` | Desktop notification |

- **Notifications.** macOS uses `osascript`, Linux uses `notify-send` in a desktop session, and Windows shows a toast from Windows PowerShell 5.1. With no notifier, or over SSH, the terminal bell rings instead. Cloud, CI, and headless sessions stay silent. On macOS, the first notification may need you to allow notifications for Script Editor.
- **Switch.** `ANDES_NOTIFY=off`, set in the environment that starts the harness, turns notifications off. Use it if your terminal already shows Claude Code's own notifications (iTerm2, kitty, Ghostty), to avoid doubles.
- **Copilot cloud agent.** It never loads plugins and has no notification event, so the hook does not run there.
- **Verified on Claude Code only.** Copilot CLI, the cloud agent, desktop pop-ups, Windows, and VS Code are untested; see the [Copilot checklist](docs/2026-09-notification-and-link-hooks.md#not-verified-copilot-checklist).

---

## Context and cost

| Measure | Old drop-in trees | Plugins |
| --- | --- | --- |
| Always-on standards | `CLAUDE.md` 1,263 words; `copilot-instructions.md` 995 words | `AGENTS.md` block, 700 words |
| Loaded automatically on a `.cs` edit (Claude Code) | 4 rules, about 2,566 words | Nothing. Only the skills the change needs |

Skill descriptions are the always-on price of each installed plugin. Measured on 2026-09-29 from the working tree with `claude --plugin-dir claude/<name> plugin details <name>` (Claude Code 2.1.207):

| Plugin | Tokens |
| --- | --- |
| `andes-core` | ~456 (~316, plus ~140 for `andes-brand`, measured 2026-10-16 on Claude Code 2.1.302) |
| `andes-dotnet` | ~1,517 |
| `andes-dotnet-wasm` | ~126 |
| `andes-angular` | ~507 |
| `andes-github` | ~278 |
| `andes-terraform` | ~98 |
| `andes-azure-devops` | ~138 |
| All seven | ~3,120 |

`andes-documents` is not counted, because it ships only for Copilot.

The figures cover skills only. The command lists no agents for a plugin loaded from disk, so agent descriptions are not counted, and MCP tool schemas are resolved at runtime.

The repo audit warns when a skill body passes 20,000 characters, an agent body passes 12,000, or an agent description passes 550.

On Copilot, output tokens cost five times as much as input tokens, and Anthropic bills reasoning as output tokens. That makes `reasoning-effort` a larger cost lever than context size; see [Agents](#agents) for the value each agent pins.

Claude Code limits the skill listing to about 1% of context, and when that overflows it drops the descriptions of rarely used skills. The routing table in `AGENTS.md` names skills by file type, so the right skill still loads without its description. Codex CLI 0.176 and later lists skills by name and path only, so on Codex the routing table is what leads to the right skill.

`effortLevel: xhigh` for the main session costs more per turn. That is why `andes-init` asks about it separately.

---

## Migrating from the drop-in trees

The pre-plugin layout is commit [`97943de`](https://github.com/Andes-Software-Solutions/awesome-claude-copilot/tree/97943de) on `main`.

1. **Install the plugins.** Follow the [Install](#install) steps for your harness.
2. **Run `andes-init`.** It lists leftovers from the old layout and offers to delete them as one batch:
   - `.claude/rules/*.md` and `.github/instructions/*.instructions.md`
   - `.claude/agents/*` and `.github/agents/*`
   - `.claude/skills/<name>` and `.github/skills/<name>` for any skill a plugin now ships
   - the MCP servers in `.mcp.json` and `.vscode/mcp.json`
   - `microsoft-docs@claude-plugins-official`, which starts a second Microsoft Learn server
3. **Move project-specific text** from `.github/copilot-instructions.md` into `AGENTS.md`, outside the markers. `andes-init` adds an `@AGENTS.md` import at the top of the file and offers the move, leaving the file as just that import.

Why cleanup matters: in Copilot CLI, project-level agents and skills win over plugin ones (first found wins). An old `.claude/skills/csharp-async` would silently shadow the plugin's `csharp-async`.

What was renamed:

| Old | New |
| --- | --- |
| `csharp-code-reviewer`, `angular-code-reviewer`, `github-actions-reviewer`, `prd-generator`, `se-technical-writer` | The same roles with an `andes-` prefix |
| `planner-expert`, `csharp-expert`, `angular-expert`, `full-stack-expert`, `csharp-dotnet-janitor` | The same roles with an `andes-` prefix (Copilot only) |
| `csharp-mcp-expert` | Merged into `andes-csharp-expert` |
| Rule `csharp` | Skill `csharp-standards` |
| Rule `terraform` | Skill `terraform-conventions` |
| Rules `aspnet-rest-apis`, `azure-functions-csharp`, `csharp-mcp-server`, `blazor-wasm` | Skills with the same names |
| Rules `api-architecture`, `ui-architecture` (kept in some repositories) | Skills `dotnet-api-architecture`, `angular-ui-architecture` |

---

## Maintaining this repository

```text
.
├── .claude-plugin/marketplace.json     # the andes marketplace for Claude Code
├── .github/plugin/marketplace.json     # the andes marketplace for Copilot (same name; adds andes-documents)
├── .agents/plugins/marketplace.json    # the andes marketplace for Codex (same name)
├── claude/andes-<name>/                # what Claude Code loads
│   ├── .claude-plugin/plugin.json      # manifest: metadata and dependencies only
│   ├── agents/                         # Claude Code agents (*.md)
│   ├── hooks/hooks.json                # Claude Code hooks (andes-core)
│   ├── skills/                         # shared; edit here, then sync
│   ├── scripts/                        # shared hook scripts; edit here, then sync (andes-core)
│   └── .mcp.json                       # Claude Code MCP servers (optional)
├── copilot/andes-<name>/               # what Copilot loads
│   ├── plugin.json                     # manifest (Agent Plugins 1.0): $schema + metadata only
│   ├── com.github.copilot/agents/      # Copilot agents (*.agent.md)
│   ├── com.github.copilot/hooks/       # Copilot hooks, hooks.json (andes-core)
│   ├── skills/                         # mirror of the Claude copy
│   ├── scripts/                        # mirror of the Claude copy (andes-core)
│   └── mcp.json                        # Copilot MCP servers, Agent Plugins format (optional; same servers)
├── codex/andes-<name>/                 # what Codex loads
│   ├── plugin.json                     # the Copilot manifest, plus Codex extensions
│   ├── agents/                         # generated from the Claude agents (*.toml); never edit
│   ├── skills/                         # mirror of the Claude copy
│   └── mcp.json                        # same as the Copilot file (optional)
├── AGENTS.md                           # the andes block (= andes-init template) + this repo's own sections
├── CLAUDE.md                           # exactly "@AGENTS.md"
├── .github/copilot-instructions.md     # exactly "@AGENTS.md" (audit: memory/copilot-stub)
├── .claude/skills/                     # maintainer-only /repo-audit, /ngrx-signals-sync, /release (not shipped)
├── .claude/settings.json               # maintainer settings; never registers the andes marketplace or its plugins
├── .mcp.json                           # maintainer MCP servers, copied from the plugins (audit: mcp/root-drift)
├── .github/workflows/repo-audit.yml    # CI
├── scripts/repo-audit.mjs              # structural audit
├── scripts/sync-shared.mjs             # mirrors skills/ and scripts/; writes the Codex agents
├── scripts/build-codex-agents.mjs      # renders Codex agents; holds their model and effort
├── scripts/release.mjs                 # release: CHANGELOG roll, tag, GitHub Release
├── scripts/upstream-skills.lock.json   # hash pin for angular-developer
├── scripts/tests/                      # node:test suites, plus run.mjs
└── docs/                               # ADRs and change records
```

**Why this layout.**

- **One folder, one format.** VS Code hands a plugin folder to more than one harness, and each reads the manifest it understands. A folder that held both formats loaded the wrong agents, so each harness now has its own tree ([ADR-003](docs/2026-09-harness-trees.md), [ADR-004](docs/2026-12-codex-harness.md)).
- **Each harness has its own marketplace file.** Claude Code reads only `.claude-plugin/marketplace.json`. Copilot CLI and VS Code read `.github/plugin/marketplace.json` first. Codex reads `.agents/plugins/marketplace.json` before the Claude file. All three are named `andes` and list the same plugins, except the Copilot-only `andes-documents`, so `andes-core@andes` resolves on each harness. A root `marketplace.json` or `.plugin/marketplace.json` would take over on Copilot, so the audit rejects both.
- **Claude Code uses its default folders.** It finds `agents/`, `skills/`, `hooks/hooks.json`, and `.mcp.json` by itself, so the manifest declares no component keys.
- **Copilot uses Agent Plugins 1.0.** A root `plugin.json` declares `"$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"`. Skills (`skills/`), MCP (`mcp.json`), and the Copilot components under `com.github.copilot/` sit at fixed locations, so that manifest has no path fields either.
- **Codex uses the same format.** Its manifest is the Copilot one plus, for `andes-core`, the onboarding skill.
- **Shared files are copied.** No harness loads a file outside a plugin root, and symbolic links do not survive a Windows checkout. `skills/` therefore exists in all three trees and `scripts/` in the two that ship hooks (`claude/`, `copilot/`), except in a Copilot-only plugin (`COPILOT_ONLY` in `scripts/sync-shared.mjs`), which exists only under `copilot/`.
- **Maintainer commands are skills.** `.claude/skills/` is read by Claude Code and by Copilot CLI (which also scans `.github/skills` and `.agents/skills`), so each command exists once. VS Code prompt files (`.github/prompts/`) never load in the CLI and are gone. No skill sets `disable-model-invocation: true`: Copilot CLI cannot invoke such a skill at all ([copilot-cli#4438](https://github.com/github/copilot-cli/issues/4438)), so skills guard in their body instead.

**Develop against live files.** Load the plugins from the Claude tree instead of the marketplace cache:

```shell
claude --plugin-dir claude                                      # every plugin
claude --plugin-dir claude/andes-core --plugin-dir claude/andes-<name>
```

To try the Codex tree from a checkout, install it into a throwaway `CODEX_HOME`. Codex copies the plugins into its cache, so reinstall after an edit:

```shell
export CODEX_HOME="$(mktemp -d)"
codex plugin marketplace add .
codex plugin add andes-core@andes
```

**Edit shared files once.** Change a skill or a hook script under `claude/`, then mirror it:

```shell
node scripts/sync-shared.mjs                 # copy claude/ to copilot/ and codex/; write the Codex agents
node scripts/sync-shared.mjs --check         # report differences, write nothing
node scripts/sync-shared.mjs --from=copilot  # after an edit under copilot/
```

The helper copies byte for byte. It refuses to overwrite a file that carries uncommitted edits unless you pass `--force`. Exit codes: `0` in sync, `10` differences found by `--check`, `2` refused, `1` the script failed.

**Bump versions on every change.** All plugins share one version. Installs are cached by version, so when any plugin changes, bump `version` in *all three* manifests of every plugin, changed or not: `claude/<name>/.claude-plugin/plugin.json`, `copilot/<name>/plugin.json`, and `codex/<name>/plugin.json`. CI enforces this on PRs with `--base`.

**Keep copies in sync.**

- **Shared files.** `skills/` and `scripts/` match between the trees that carry them (`mirror/missing`, `mirror/drift`). Binary files, such as the fonts in `andes-pdf`, compare byte for byte, and `__pycache__` and `node_modules` are never mirrored.
- **Shared skill files.** A skill's scripts read only their own folder, so some files exist once per skill:
  - Every `andes-documents` skill carries the same `assets/brand.json` and `assets/logo/` files as andes-core's `andes-brand`, which owns them.
  - The docx, xlsx, and pptx skills carry the same `scripts/office_pkg.py` and `scripts/office_render.py`.

  `sharedSkillFiles` in the audit lists each file by `plugin/skill`, with the original first. Edit one copy, copy it over the others, then sync (`skills/shared-missing`, `skills/shared-drift`). PNG files compare byte for byte. `skills/brand-contrast` checks every color pair the brand file declares against the WCAG minimums.
- **Tree contents.** A plugin root holds only its own harness's entries (`isolation/*`). Agents are never mirrored.
- **Codex agents.** `codex/<name>/agents/*.toml` is generated from the Claude agents (`codex-agents/*`). Edit the Claude agent, then sync. A new Claude agent needs a `CODEX_EFFORT` entry in `scripts/build-codex-agents.mjs`.
- **Agent twins.** A Claude agent and its Copilot twin change together, and their descriptions match apart from the word PROACTIVELY. Copilot-only agents are listed in the audit's `copilotOnlyAgents`.
- **Copilot agents.** No `target`, so they load in VS Code and `github-copilot`; `model` as a pair from the audit's `modelParity` table, CLI slug first and VS Code display name second (`[claude-sonnet-5.5, Claude Sonnet 5.5 (copilot)]`); `reasoning-effort` equal to the audit's `copilotEffort` table; plain tool aliases (`read`, `edit`, `search`, `execute`, `agent`, `web`, `todo`) and exact `server/tool` MCP grants; no `argument-hint` or `vscode/*` tools; no `handoffs` except on `andes-planner-expert`, whose targets must be marketplace agents or the built-in `agent`; an `agents:` list only together with the `agent` tool, and never pointing at an agent that has `disable-model-invocation: true`.
- **Manifests and marketplaces.** All manifests of a plugin carry the same `version` and `description`. The Claude and Copilot marketplace entries repeat that description; the Codex ones carry none. A Codex manifest equals its Copilot twin apart from the extensions (`manifests/codex-drift`). A Copilot-only plugin has only its Copilot manifest and Copilot marketplace entry (`manifests/copilot-only` fails if it reappears under `claude/` or `codex/`).
- **MCP files.** `.mcp.json` and `mcp.json` list the same servers, and the two `mcp.json` files are identical.
- **Hook files.** `claude/andes-core/hooks/hooks.json` and `copilot/andes-core/com.github.copilot/hooks/hooks.json` run the same `scripts/*.mjs` for the one event pair (`Notification`/`notification`), and each passes its own `--harness` value. Hook scripts import only `node:` built-ins, because an installed plugin has no `node_modules`.
- **The `AGENTS.md` block.** Edit `claude/andes-core/skills/andes-init/assets/agents-block.md`, sync, then copy it word for word between the markers in `AGENTS.md`. Keep Codex-only instructions out of its `## Review loop` section.
- **The review loop.** Copy its `## Review loop` section word for word into the Copilot implementers.

**Never edit `angular-developer`.** All three copies, under `andes-angular/skills/` in `claude/`, `copilot/`, and `codex/`, are vendored from upstream and hash-pinned in `scripts/upstream-skills.lock.json`. The audit fails on any local edit.

**Conventions.**

- **Skills.** The folder name equals the `name` field. Descriptions are trigger-style ("Use when …") and at most 400 characters. No `paths:` or `applyTo:` frontmatter. Refer to other skills and agents by name, never by a `.claude/` or `.github/` path, because those paths don't exist once a plugin is installed.
- **Agents.** Each is named `andes-<role>`, equal to its file stem, and pins a model. Claude `effort` is `high` for every agent.
  - **Model parity.** Copilot models follow the parity table in `scripts/repo-audit.mjs`. Per-harness overrides must be recorded there and in `docs/`.
  - **Reviewers.** They keep High/Medium only and get no edit or agent tools.

**Audit.** Run the audit before committing:

```shell
node scripts/repo-audit.mjs                     # human-readable report
node scripts/repo-audit.mjs --strict            # warnings also fail
node scripts/repo-audit.mjs --base=origin/main  # also require version bumps for changed plugins
node scripts/sync-shared.mjs --check            # mirrors and Codex agents are up to date
claude plugin validate .                        # Claude marketplace manifest
```

- **Checks:** `manifests`, `isolation`, `mirror`, `codex-agents`, `skills`, `harness-paths`, `agents`, `mcp`, `hooks`, `memory`, `testing-policy`, `csharp-policy`, `registry`, `changelog`, `links`.
- **`links`** runs `scripts/check-links.mjs` on every Markdown file in the repository (except the vendored `angular-developer`, the `andes-init` templates, and the mirrored copies under `copilot/` and `codex/`), so a broken link fails CI and blocks `/release`. Check files directly with `node scripts/check-links.mjs <file.md>…` (exit `0` clean, `10` findings, `1` error).
- **Exit codes:** `0` clean, `10` findings, `1` the script failed.
- **`/repo-audit`** runs the same checks inside Claude Code or Copilot CLI (it is a skill in `.claude/skills/`). It is report-only unless you pass `--fix`, which applies only mechanical repairs and never commits.

**Release.** Plugins are versioned per change; a release is the marketplace event. From a clean, up-to-date `main`:

```text
/release minor            # dry run first, then asks for a yes
node scripts/release.mjs minor --dry-run   # the script underneath
```

`scripts/release.mjs` checks the branch, tree, `gh` login, audit, and `claude plugin validate`, then moves `## [Unreleased]` in `CHANGELOG.md` under `## [X.Y.Z] - <date>` (keeping the compare links), commits `chore(release): vX.Y.Z`, tags `vX.Y.Z`, pushes with the tag, and creates the GitHub Release with that section plus a table of the plugin versions it ships. Exit codes: `0` released or dry run, `2` a precondition failed, `1` the script failed. It never touches plugin versions.

**CI.** `.github/workflows/repo-audit.yml` runs on PRs that touch plugin or config paths or any Markdown file, and on pushes to `main`.

- Audit errors fail the job. Warnings stay advisory.
- `claude plugin validate --strict` runs on the Claude marketplace and on every plugin under `claude/`. CI does not validate the Copilot tree; the audit covers it, including the Copilot-only `andes-documents`.
- Codex has no manifest validator, so CI installs every Codex plugin and its agents with a pinned Codex CLI, without sign-in, and checks that Codex names each agent in the model's input.
- `node scripts/tests/run.mjs` runs the script tests once per tree that ships hooks (suites with one copy, such as the link checker and the Codex agent tests, simply run twice). To run one tree, set `ANDES_TREE` to `claude` or `copilot` and name the files (`node --test scripts/tests/check-links.test.mjs scripts/tests/codex-agents.test.mjs scripts/tests/notify.test.mjs`): `node --test <dir>` fails on Node 22.
- Actions are SHA-pinned and kept current by Dependabot.

**NgRx sync.** `ngrx-signal-store` is pinned to upstream NgRx doc snapshots in its `sources.json`. Check and refresh it with:

```text
/ngrx-signals-sync              # check, and update the skill if upstream moved
/ngrx-signals-sync --check-only # report drift only
```

The underlying check is `node claude/andes-angular/skills/ngrx-signal-store/scripts/check-updates.mjs`, with exit codes `0` current, `10` drifted, `1` failed. Set `GITHUB_TOKEN` to raise the API rate limit. Never hand-edit the shas in `sources.json`; use `--pin`. A sync leaves edits in the working tree for review, mirrors them into `copilot/` and `codex/`, and bumps the shared version.

**Requirements:**

- **Node.** 18 or later runs the audit, sync, and hook scripts, which use only built-ins. The `andes-core` hooks need it on `PATH` wherever Claude Code or Copilot runs, and the Codex agent installer needs it wherever you run `andes-init` in Codex. CI uses Node 22.
- **Docker** for the `terraform` MCP server.
- **The [`gh` CLI](https://cli.github.com)** for turning PRD stories into GitHub issues.
- **Azure CLI** (`az login`), **Node.js 20+**, and an `ADO_ORG` environment variable for the `azure-devops` MCP server.
- **Python 3.9+**, plus **Node.js 18+** for Word and PowerPoint, for the `andes-documents` skills. LibreOffice and poppler render the page and slide previews `andes-document-designer` reviews (see [Office and PDF documents](#office-and-pdf-documents)).

---

## Docs

- [docs/2026-09-plugin-architecture.md](docs/2026-09-plugin-architecture.md) is the ADR for the marketplace. It covers verification results, the Copilot checklist, and fallbacks. Its one-folder layout is replaced by ADR-003.
- [docs/2026-09-harness-trees.md](docs/2026-09-harness-trees.md) is ADR-003. It records why each harness has its own plugin tree and marketplace file, how shared files are mirrored, the `isolation` and `mirror` audit checks, and the client checks still to run.
- [docs/2026-12-codex-harness.md](docs/2026-12-codex-harness.md) is ADR-004. It records the Codex tree and marketplace, the generated agents and their installer, the limits on Codex, and what is verified and not.
- [docs/2026-09-copilot-harness-and-release.md](docs/2026-09-copilot-harness-and-release.md) records the move to the `github-copilot` harness, the planner → PRD direction, Context7 in `andes-core`, the C# non-negotiables, maintainer skills, and the release process.
- [docs/2026-09-architecture-skills.md](docs/2026-09-architecture-skills.md) records the `dotnet-api-architecture` and `angular-ui-architecture` skills: the split between `SKILL.md` and `references/`, the routing rows, and the decisions on EF mapping, test layout, and styling.
- [docs/2026-09-persistence-layout-and-ef-core-entity-skills.md](docs/2026-09-persistence-layout-and-ef-core-entity-skills.md) records one type per file with `Models/` subfolders, a plumbing-only Repository (its repositories-in-Service rule is superseded), and the `ef-core-base-entities` and `ef-core-enum-reference-tables` skills.
- [docs/2026-09-azure-devops-plugin.md](docs/2026-09-azure-devops-plugin.md) records the `andes-azure-devops` plugin: the local stdio server and its three domains, `azcli` authentication, the `ADO-STATUS` contract, why removal is `State = Removed`, and the open Copilot `${ADO_ORG}` question.
- [docs/2026-09-copilot-reasoning-effort.md](docs/2026-09-copilot-reasoning-effort.md) records the per-agent `reasoning-effort` values on Copilot, the removal of `target`, the context trims, and what is still unverified.
- [docs/2026-09-planner-handoffs.md](docs/2026-09-planner-handoffs.md) records why the planner declares handoff buttons for VS Code Local sessions, the audit exemption, and when the buttons will be removed.
- [docs/2026-09-maintainer-mcp-servers.md](docs/2026-09-maintainer-mcp-servers.md) records why this repository starts its own MCP servers from the root `.mcp.json` and never installs its own marketplace, and the audit rules that keep the root entries in step with the plugins.
- [docs/2026-09-services-own-data-access-and-scaffold.md](docs/2026-09-services-own-data-access-and-scaffold.md) records why services query the `DbContext` directly with no repository layer, `Add` over `AddAsync`, the single `GlobalExceptionHandler`, `DateTimeOffset` timestamps, and the `andes-scaffold` skill.
- [docs/2026-10-ef-core-connection-resiliency.md](docs/2026-10-ef-core-connection-resiliency.md) records why every relational `DbContext` retries on failure, the execution-strategy rule for explicit transactions, and why test fixtures build their options without retry.
- [docs/2026-09-notification-and-link-hooks.md](docs/2026-09-notification-and-link-hooks.md) records the `andes-core` notification and link-check hooks: where the hook files sit, the event map, each harness's output channel, the cloud-agent copy `andes-init` installs, the audit's `hooks` and `links` checks, and the Copilot checklist. The Stop and link-check hooks were later removed.
- [docs/2026-10-entity-limits-int-keys-and-notification-only-hooks.md](docs/2026-10-entity-limits-int-keys-and-notification-only-hooks.md) records `<Entity>Limits` in `Common/Constants/<Feature>/`, generic base entities with `Guid` or `int` keys, the floating Azure DevOps server and its Copilot CLI registration, the notification-only hook set, the removed `find_examples` grant, and the `@AGENTS.md` stub in `.github/copilot-instructions.md`.
- [docs/2026-10-copilot-subagent-name-and-done.md](docs/2026-10-copilot-subagent-name-and-done.md) records the `name` argument Copilot CLI's `task` call requires, the definition of done in the review loop and the planner's done clause, and why the janitor now documents through the writer.
- [docs/2026-10-copilot-writer-haiku-5-5.md](docs/2026-10-copilot-writer-haiku-5-5.md) records why the Copilot `andes-se-technical-writer` moved to Claude Haiku 5.5 at `medium` effort, the cost comparison, and the Copilot CLI 1.0.94 floor.
- [docs/2026-10-andes-documents-plugin.md](docs/2026-10-andes-documents-plugin.md) records the `andes-documents` plugin: why the skills are original work, the stack per format, the shared `brand.json` and its audit rules, the bundled OFL fonts, the runtime prerequisites, and what is deferred or unverified.
- The `docs/2026-08-*.md` files record earlier decisions. Parts of them are superseded by the ADR.
- [CHANGELOG.md](CHANGELOG.md)

## License

[MIT](LICENSE). The fonts bundled in `andes-pdf` are under the SIL Open Font License 1.1: [Inter](copilot/andes-documents/skills/andes-pdf/assets/fonts/OFL-Inter.txt) and [Montserrat](copilot/andes-documents/skills/andes-pdf/assets/fonts/OFL-Montserrat.txt).
