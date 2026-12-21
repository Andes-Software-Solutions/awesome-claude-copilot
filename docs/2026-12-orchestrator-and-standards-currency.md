# Copilot orchestrator agent and a standards currency pass

**Date:** 2026-12-20. **Status:** accepted. Ships in 1.17.0 (all plugins, lockstep; block marker `<!-- andes:begin v1.17.0 -->`). Builds on [2026-11-agent-effort-rebalance.md](2026-11-agent-effort-rebalance.md) and [2026-11-standards-revision.md](2026-11-standards-revision.md).

## Why

Two gaps, one release.

**No single entry point on Copilot.** The planner, the implementers, the reviewers, and the writer are separate agents. Starting a task meant picking the right one yourself, then remembering to plan first, approve the plan, hand the implementer the project context, and check that the review and docs steps ran. Claude Code does this in its main session; Copilot has no equivalent.

**Standards had drifted from the platforms.** .NET 11 (STS, C# 15) shipped in November 2026 and Angular v22.2 and v22.3 added error boundaries and router resources. A currency check against the docs also found two rules that were wrong: route-level `providers` do not end a store's lifetime with the route, and `andes-scaffold` took its target framework from whichever SDK happened to be installed.

## What shipped

### A. `andes-orchestrator` (Copilot only, `andes-core`)

File: `copilot/andes-core/com.github.copilot/agents/andes-orchestrator.agent.md`. No Claude twin: Claude's main session is the orchestrator.

| Phase | Behavior |
| --- | --- |
| 0. Context packet | Builds a packet of at most 25 lines and passes it with every dispatch: the project sections of `AGENTS.md` after `andes:end`, the .NET TFM and SDK, the Angular version and test runner (via `list_projects`), matching `docs/prd` and `docs/plans` files, and the installed routes. Reads config files only. |
| 1. Plan | Always plans through `andes-planner-expert`. |
| 2. Approve | Stops for explicit user approval of the plan. |
| 3. Dispatch | Sends the plan's Recommended agent: `andes-csharp-expert`, `andes-csharp-dotnet-janitor`, `andes-angular-expert`, `andes-full-stack-expert`, or `andes-se-technical-writer`. A route that belongs to the default agent (Terraform and similar) or to an uninstalled plugin stops the run and tells you which agent to run. |
| 4. Verify | Reads the report for a review verdict (the implementer's loop owns both rounds), that the writer ran, and the build and test result, then reports. |
| No reviewer, no re-dispatch | It lists no reviewer in `agents:` and never re-delegates to the implementer. No verdict: it reports the change as "unreviewed", lists the changed files, and names the reviewer for you to run. Request changes after round 2: it reports the open High findings. Build or tests failing, or an incomplete report: it reports with the failure output. Writer missing: it invokes `andes-se-technical-writer` once, only after a passing verdict. A follow-up you ask for starts again at planning. |

Configuration:

| Setting | Value |
| --- | --- |
| Model | `[claude-opus-5.5, Claude Opus 5.5 (copilot)]` |
| `reasoning-effort` | `high` |
| `disable-model-invocation` | `true` (select it with `/agent andes-orchestrator`) |
| Tools | `read`, `search`, `agent`, `todo`, plus `microsoft-learn/microsoft_docs_search`, `microsoft-learn/microsoft_docs_fetch`, `angular-cli/list_projects`, `context7/resolve-library-id`, `context7/query-docs`. No `edit`, `execute`, or `web`. |

Audit changes in `scripts/repo-audit.mjs`:

- `copilotOnlyAgents`, `copilotEffort` (`high`), and `requiredMcpGrants` list the agent.
- New config `orchestratorScope` and new error rule `agents/orchestrator-scope`, documented in `.claude/skills/repo-audit/SKILL.md`. Verified: the rule fires when `edit` is added to the agent, or when a reviewer is added to `agents:`.

### B. Standards currency

**Angular and NgRx**

| Area | Change |
| --- | --- |
| `angular-developer` | Re-vendored from angular/skills at upstream commit `a121d0d7` (2026-12-09), previously `f0c2fbd` (2026-10-20). Adds `references/error-boundary.md` and updates `SKILL.md` and the `cli`, `components`, `data-resolvers` (router resources), `mcp`, `migrations`, and `router-testing` references. `scripts/upstream-skills.lock.json` carries the new `computedHash` and `treeSha256`. |
| Route-injector lifetime (fix) | `angular-standards` (Routing), `angular-ui-architecture` (route providers rule), and `ngrx-signal-store` (lifetime rule) now say route-level `providers` outlive the route unless `provideRouter(..., withAutoCleanupInjectors())` (stable in v22.2) is on. Both Angular reviewer twins flag a route-scoped store without it on v22.2+. |
| Template error boundaries | `@boundary` / `@error`, v22.2+, developer preview. Not a replacement for `ErrorHandler`, and it does not catch projected `ng-content`. |
| Route `resources:` | `withRouterResources()`, v22.2+, as an alternative to resolvers: parallel loading, `nonBlocking()`, `.reload()`. `angular-ui-architecture` gets a placement row (inline in `<feature>.routes.ts`). |
| Router error boundaries | `withErrorBoundaries()` and an eager `errorComponent`, v22.3+. |
| NgRx | `@ngrx/signals` 22.0.1 docs verified current (`check-updates.mjs` exits 0); no re-pin. Angular v22 stays the current major. |

**.NET** (default stays .NET 10 LTS; .NET 11 STS guidance is version-gated)

| Skill | Change |
| --- | --- |
| `andes-scaffold` (fix) | Asks for the TFM (default `net10.0`, `net11.0` only on request), passes `--framework <TFM>` to every project `dotnet new`, sets `<TargetFramework>` in `Directory.Build.props`, keeps EF Core and ASP.NET Core packages on the TFM's major, and checks the matching ASP.NET Core runtime. |
| `csharp-standards` | C# 15 on .NET 11: collection expression arguments `with(...)`, union types, closed hierarchies, extension indexers, labeled `break`/`continue` (memory safety preview stays off). Fixed case sets use a `closed` base with `sealed` leaves. Description reads "C# 14/15", also in the `andes-dotnet` plugin and both marketplace descriptions. |
| `aspnet-rest-apis` | `ValidationEndpointFilter` returns early when `Response.StatusCode >= 400`, on all versions. ASP.NET Core 11 emits OpenAPI 3.2 by default; set `OpenApiVersion = OpenApi3_1` when a consumer cannot read 3.2. |
| `ef-core` | States the EF Core 10 target and adds an "EF Core 11 (net11.0 only)" section: SQL Server compatibility level 160 default (`UseCompatibilityLevel(150)` to opt out), `Microsoft.Data.SqlClient.Extensions.Azure` for Entra auth, `AsSplitQuery` `DbQueryConcurrencyException`, complex-type member configuration, keys, and indexes, `MigrateAsync` throwing with no migrations, `LastMigrationId` snapshot merge conflicts, CA1707 on ID-prefixed migration class names, `RemoveDbContext`. |
| `csharp-xunit` and `database-ladder.md` | Built-in `dotnet new xunit --xunit-version v3` on the .NET 11 SDK. The `global.json` Microsoft Testing Platform opt-in applies on the .NET 10 SDK and later. New `dotnet test` options `--timeout`, `--maximum-failed-tests`, `--no-dependencies`, and `DOTNET_TEST_RUNNER`. `RemoveDbContext` in `WebApplicationFactory` tests; `MigrateAsync` only once a migration exists. |
| `azure-functions-csharp` | .NET 11 is GA on the isolated worker and Flex Consumption; .NET 10 stays the default; `net11.0` needs `Azure.Functions.Sdk` 1.0.1 or later. |
| `blazor-wasm` | .NET 11: `Components.Gateway` replaces DevServer (drop `inspectUri`), `Virtualize` variable heights with `OverscanCount` default 3 to 15, analyzer BL0010 on `InvokeVoidAsync`, environment variables load into `IConfiguration` (still no secrets). |
| `csharp-mcp-server` | `dotnet new mcpserver` ships in the .NET 11 SDK. |

Unchanged after verification: `microsoft-agent-framework` (core v1.13.0), `csharp-async`, `exception-handling`, and the FluentValidation-only rule.

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| D1 | The orchestrator always plans first and stops for approval | Chosen by the user. The plan is the cheapest place to catch a wrong route, and the approval gate keeps an Opus-led run from dispatching an implementer unprompted. |
| D2 | It delegates only: no `edit`, `execute`, or `web`, enforced by `agents/orchestrator-scope` | Its one job is routing. A tool it does not hold cannot be misused, and the audit fails the build if one is added. |
| D3 | Opus 5.5 at `high` | Chosen by the user. The routing and verification calls are the judgment-heavy part. |
| D4 | `disable-model-invocation: true`; select it by hand | The full-stack route nests three levels below the orchestrator (full-stack, a stack expert, then a reviewer or the writer). Copilot CLI's `COPILOT_SUBAGENT_MAX_DEPTH` default is documented as 4 in one table and 6 in another, and at the limit the innermost agent cannot spawn subagents. If the default agent could nest the orchestrator, one more level would be lost. |
| D5 | A context packet instead of relying on inheritance | Copilot CLI subagents receive neither `AGENTS.md` (an opt-in `include-custom-instructions: true` exists) nor the conversation. The packet is capped at 25 lines so each dispatch stays small. |
| D6 | No reviewers; report instead of re-dispatching; writer once, only after a passing verdict | The user first chose reviewers as a fallback, then reversed it (2026-12-20). Each implementer's loop already runs up to two review rounds, so an orchestrator reviewer plus a re-delegated fix, which restarts that loop, could reach four. The orchestrator now reports an unreviewed change, open High findings, or a failing build instead, and invokes the writer once only after a passing verdict. |
| D7 | Full-stack dispatch carries a concurrency instruction | Copilot CLI caps concurrent subagents by plan (Pro and Pro+: 4). Full-stack under the orchestrator can reach five (full-stack, two stack experts, two reviewers). A rejected call waits and retries; it never skips review. |
| D8 | No Claude twin | Claude's main session already orchestrates. |
| D9 | Stay on .NET 10 LTS by default | Chosen by the user. .NET 10 and .NET 11 both end support in November 2028, so the STS release brings no longer runway. `net11.0` guidance is version-gated. |
| D10 | `andes-scaffold` asks for the TFM | Taking it from the installed SDK made the output depend on the machine. |
| D11 | Version-gate every preview or new-major feature | The skills must stay correct for the version in the repo. Error boundaries and router resources are developer preview. |
| D12 | NgRx not re-pinned | The 22.0.1 docs are current, and Angular v23 is expected around June 2027 on the annual cadence. |

Out of scope: `include-custom-instructions` on the implementers, changes to the planner's handoffs, and a Claude twin.

## Audit rules

| Rule | Severity | Fails when |
| --- | --- | --- |
| `agents/orchestrator-scope` | error | `andes-orchestrator` is granted `edit` or `execute`, or its `agents:` lists any `*-reviewer` (`forbiddenSubagentSuffix`) |

Verified both ways: adding `edit` fails the rule, and re-adding `andes-csharp-code-reviewer` to `agents:` fails it too.

The existing `agents/effort`, `agents/model-parity`, and MCP grant checks now cover the orchestrator through `copilotEffort`, `copilotOnlyAgents`, and `requiredMcpGrants`.

## Cost

An orchestrated run adds one Opus 5.5 `high` hop on top of the planner and the implementer, so it consumes more AI Credits than starting the implementer directly. An output token costs five times an input token (see [2026-11-agent-effort-rebalance.md](2026-11-agent-effort-rebalance.md#cost)). The orchestrator's own context stays small because exploration is the planner's job, and its packet is capped at 25 lines. Starting an implementer directly remains available when you do not need the routing or the verification.

## Validation

- `node scripts/sync-shared.mjs --check`: in sync.
- `node scripts/repo-audit.mjs`: 0 errors, also with `--base=main`. One expected upstream warning: the `angular-developer` description is 472 characters.
- `node scripts/tests/run.mjs`: 19 of 19 hook and link tests pass.
- `claude plugin validate . --strict`: passes.
- NgRx docs check: exit 0.
- No live Copilot run. It spends AI Credits and is pending the user's approval.

## Not verified

- **Subagent depth.** Whether Copilot CLI's effective default is 4 or 6, and whether the top-level agent counts as depth 0 or 1.
- **Concurrency accounting.** Whether the Pro+ cap counts nested subagents, and whether a token-billed plan gets the usage-based default (32).
- **VS Code.** That the orchestrator loads, how `disable-model-invocation` behaves, and nested delegation. VS Code Local sessions block subagent-to-subagent calls unless `chat.subagents.allowInvocationsFromSubagents` is on (maximum depth 5), so the full-stack route needs it; the README says so.
- **Copilot CLI and `disable-model-invocation`.** The CLI's field table lists `infer` instead. To check, start a session and confirm the default agent does not offer the orchestrator.
- **Scalar and OpenAPI 3.2.** Whether Scalar renders it, which is why `OpenApi3_1` is the documented workaround.
- **FluentValidation on a null request.** Behavior was not exercised.

## References

- [Copilot CLI command reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference)
- [Custom agents configuration](https://docs.github.com/en/copilot/reference/custom-agents-configuration)
- [VS Code subagents](https://code.visualstudio.com/docs/agents/run/subagents)
- [.NET releases and support](https://learn.microsoft.com/dotnet/core/releases-and-support)
- [What's new in C# 15](https://learn.microsoft.com/dotnet/csharp/whats-new/csharp-15)
- [EF Core 11 breaking changes](https://learn.microsoft.com/ef/core/what-is-new/ef-core-11.0/breaking-changes)
- [What's new in ASP.NET Core 11](https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-11)
- [`dotnet new` SDK templates](https://learn.microsoft.com/dotnet/core/tools/dotnet-new-sdk-templates)
- [`withAutoCleanupInjectors`](https://angular.dev/api/router/withAutoCleanupInjectors)
- [Template error boundaries](https://angular.dev/guide/templates/error-boundaries)
- [Fetching route data with resources](https://angular.dev/guide/routing/data-fetching-with-resources)
- [Router error boundaries](https://angular.dev/guide/routing/error-boundaries)
