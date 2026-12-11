# AGENTS.md — Agent Operating Rules · {{PROJECT}}

> **Updated:** {{DATE}} · **ACF template:** v2.1.0 (see the framework's `CHANGELOG.md` before upgrading) · **Stable anchors:** `[R-*]` = rule, `[F-*]` = flow — cite the anchor, never "item N". · **Always-check list:** §0 `[R-CHECK]`.
> **One home per fact:** rules and lessons → this file · system, contracts and inventory → `PROJECT_CONTEXT.md` · status and backlog → `ROADMAP.md` · what already happened → `LOGS.md`.
> **How to read:** hot up to `<!-- end-hot -->` (the `init-project-context` skill reads only that); the rest is cold, opened on demand through the **Map** below. Section numbering is preserved on both sides.

## Reading map (on demand)
> **Hot** = everything above `<!-- end-hot -->`. **Cold** = sections below the marker, original numbering; open with `Grep '^### <no.>'` → `Read` from that line to the next heading. The "Read when" column is the trigger: no trigger, no read.

| Section (cold) | What it answers | Read when |
|---|---|---|
| §1.2.1 Diagnostic techniques | how to measure before assuming (network, logs, environment) | when opening any investigation; `[F-FAIL]` |
| §1.7 `[R-TOOLS]` | inspection tools and project scripts | before choosing a selector/route/command in a new area |
| §2.3 Failure signatures | what each recurring message/symptom means | `[F-FAIL]`, with the failure log at hand |
| §3.3 `[R-MOCK]` <!-- QA --> | lessons on mocks, intercepts, timing | before writing or changing any mock; `[F-FAIL]` on assertion/timeout |
| §3.5 `[R-SEL]` <!-- QA --> | selectors, visibility, DOM × network sync | before choosing a selector; "not found"/"not visible"/"detached" |
| §3.6 `[R-AFP]` <!-- QA --> | assertions that pass without proving anything | when reviewing or writing an assertion |
| §3.7 `[R-ARCH]` <!-- DEV --> | architecture patterns and implementation lessons per layer | before creating a module/route/component; when reviewing a PR |
| §4.x `[R-UI]` / `[R-DOM]` | how the real system behaves, per screen or domain | the task touches that screen/domain; before assuming behavior |
| §5 `[R-ERR]` | error categories, diagnostic artifacts, reports | when reading a failure log; when changing runner/reporter config |
| §7 `[R-README]` | public README standard: title, badges, section order, author, license | before editing `README.md`; a test count, tool version or CI change |
| `PROJECT_CONTEXT.md` §6+ | business rules, contracts, inventory | see that file's Map |
| `ROADMAP.md` §5 | full body of each backlog item | when picking an item from table §2 (`Grep "#### <ID>"`) |
| `LOGS.md` (Grep by issue/PR/identifier) | what was already validated, how, and what was removed on purpose | (1) operator cites an issue/PR → check before acting; (2) `[F-CREATE]` step 1; (3) a "validated" item is breaking → when/how it was validated; (4) question about what was done; (5) `update-context` before writing |

---

## 0. Core Guidelines — always check `[R-CHECK]`
Operational discipline checklist, valid for **every** turn.

| When | Check |
|---|---|
| Session start | read only the hot part (`[R-SKILL]` §6.1); measure the real state (`git status`, {{STATE_CHECK}}) instead of trusting the docs alone |
| Start of an answer about an issue/task | `[R-ISSUE]`: state the identifier the operator gave in chat; no identifier → ask before acting |
| Before coding | `[R-EVID]`: evidence first (log, error, real code), never guess; `[R-CRIT]`: assess the operator's suggestion before implementing |
| Before changing architecture | `[R-PLAN]`: plan approved by the operator before implementing |
| Running or committing tests | `[R-ONLY]`: isolate new/changed tests until the operator's "ok", never commit an isolation mark; `[R-COUNT]`: canonical count = static blocks only |
| Fixing a failure | `[R-DIAG]`: 2 attempts on the same cause or 3 fixes on the same target → stop and ask; `[R-CAUSE]`: real bug × test/environment error |
| Closing the turn | `[R-SYNC]`: docs synced in the same turn; summary of what was touched (`[R-TOUCHED]`) |
| Writing a comment, commit or doc | `[R-COMMENT]`: {{LANGUAGE}}; `[R-COMMIT]`: Conventional Commits, {{COMMIT_ATTRIBUTION}} |

### 0.1 Maintaining this knowledge base `[R-DOC]`
- **Single source of truth = `.agents/`.** Other agent rule files (`CLAUDE.md`, `.cursorrules`…) are not project policy; on conflict, `.agents/` wins.
- **Hot × cold:** each file has the `<!-- end-hot -->` marker. Above it, only what changes the next turn's action for any task; below it, lookup via Map/Grep, numbering preserved. A new lesson goes **into the cold section of its topic** (the Map points to it), never into the hot part. Backlog item = 1 row in the `ROADMAP.md` §2 table + body in §5. History goes to `LOGS.md`.
- New lesson = 1 line in the owning section (symptom → cause → rule), dated `YYYY-MM-DD`, with issue/PR. A superseded rule is rewritten in place; never stack "Update (date)" entries.
- **Short lines:** the agent reads line by line. `{{LINT_CMD}}` (`.agents/lint-agents.js`, called by the `pre-commit` skill) fails on a line over the ceiling, hot part (marker + `[HOT]`) over the per-file ceiling, missing marker, duplicated section numbering, or an unfilled `{{...}}` placeholder.
- The `<!-- QA -->` and `<!-- DEV -->` blocks have their own numbering (QA §3.3–§3.6, DEV §3.7) and may coexist; delete the one that does not apply to the project, along with its Map row.
- Generic tool names (Grep, Read, Bash, `node`), never those of a specific IDE.

---

## 1. Agent governance

### 1.1 Conduct `[R-GOV]`
| Anchor | Rule |
|---|---|
| `R-EVID` | Before coding: logs, real error, real code. Never guess. Missing input → ask the operator. |
| `R-CRIT` | Critically assess every technical suggestion from the operator; if there is a more robust approach, raise it before implementing. |
| `R-PLAN` | Architecture changes only with explicit approval. Pre-authorized without asking: syncing docs after a change (`[R-SYNC]`). |
| `R-DELTA` | A fix = the smallest delta; refactoring is a separate proposal, never in the same diff as the fix. |
| `R-CAUSE` | Separate system defects from test/environment defects; never force green. |
| `R-ISSUE` | The issue/task identifier is the one the operator states in chat, never inferred from pasted text. |
| `R-COMMIT` | Conventional Commits; {{COMMIT_ATTRIBUTION}}. |
| `R-COMMENT` | Comments, docs and commits always in {{LANGUAGE}}. |
| `R-INCR` | Discovered a behavior, contract or fragility → record it in `.agents/` in the same turn, in the `[R-DOC]` format. |
| `R-TOUCHED` | Every turn summary lists what was created/changed (file, identifier), without waiting to be asked. |

### 1.2 Diagnostic budget `[R-DIAG]`
| Trigger | Limit | Action when reached |
|---|---|---|
| Same presumed root cause | 2 attempts in a row | stop and escalate |
| Fix attempts on the same target | 3, even with new evidence | ask the operator: continue, rescope or declare unfeasible |
| Expensive investigation (real environment, repeated runs) | state an estimate when starting | proactive check-in when exceeded |
| Reading/searching without a formed hypothesis | 5 to 8 calls per turn | stop, report the executive diagnosis and align |
- Measurement and diagnostic techniques: **§1.2.1**, on demand.

### 1.3 Execution `[R-RUN]`
- {{RUN_COMMANDS}}
- Never edit the operator's configuration files ({{OPERATOR_FILES}}); pass flags on the command line.

### 1.4 Multi-session `[R-MULTI]`
{{MULTI_SESSION}}

### 1.5 Documentation sync `[R-SYNC]`
- Created/changed/removed a {{INVENTORY_UNIT}} → in the same turn: `PROJECT_CONTEXT.md` §1 (counts) and §10 (inventory); `ROADMAP.md` §1; README summary line, Executive Summary and test distribution table, following `[R-README]` (§7).
- Delivered backlog item → leaves `ROADMAP.md` §2/§5 and becomes ≤ 3 lines in `LOGS.md` §2.
- Change to a skill, hook or agent tool → README (agents section) in the same turn.

### 1.6 Isolation and skip lifecycle `[R-ONLY]`
- Isolation marks in this project: {{ISOLATION_MARKS}} (e.g. `it.only`/`describe.only`, `@wip`, `test.only`); skip marks: {{SKIP_MARKS}} (e.g. `it.skip`, `@skip`, `test.fixme`).
- A new or changed test runs isolated until the operator says "ok" (sign-off). Then the mark is removed and the sign-off goes to `LOGS.md` §1 (1 line).
- An isolation mark is **never committed**: `pre-commit` blocks on it. While active, it shows in `ROADMAP.md` §1 and as `[ONLY]` in the inventory.
- A skip needs a reason and a re-enable condition, recorded as `[SKIP]` in the inventory and in `ROADMAP.md` §1. Never skip to force green (`[R-CAUSE]`).
- Never add or remove marks that belong to another session or to the operator.

### 1.8 Canonical count `[R-COUNT]`
- Canonical count = static {{COUNT_UNIT}} blocks in the code (e.g. `it()`, `test()`, `Scenario`). Never `describe`/`context`, and never runtime counts (loops, `Examples` rows, browser/device matrix).
- Executions (per browser, device or mode) may be reported, always labeled as executions, next to the canonical count.
- The same number appears in `PROJECT_CONTEXT.md` §1, `ROADMAP.md` §1 and the README; recount by Grep whenever a test is created, changed or removed (`[R-SYNC]`).

---

## 2. Canonical flows

### 2.1 Create or change a {{INVENTORY_UNIT}} `[F-CREATE]`
0. **Check the Map** and open the topic's cold sections before any step.
1. **Does it already exist?** Grep `PROJECT_CONTEXT.md` §10 and `LOGS.md` (something removed/discarded on purpose is not recreated).
2. **"Suggested" contract/behavior** → measure it on the real system before writing.
3. **Write** following §3.
4. **Validate** ({{RUN_COMMANDS_SHORT}}) → docs `[R-SYNC]`.

### 2.2 Fix a failure `[F-FAIL]`
0. Read the evidence ({{FAILURE_EVIDENCE}}). Open the cold sections the Map associates with the symptom before proposing a fix.
1. Classify: environment/infra · contract · logic · test/mock. First step for each category in §2.3.
2. Minimal fix `[R-DELTA]` → validate only the target → report `[R-REPORT]`.

### 2.4 Failure report to the operator `[R-REPORT]`
Required: (1) category; (2) evidence; (3) probable root cause (1 to 3 ranked hypotheses); (4) proposed action; (5) collateral impact. "It seems that…" is forbidden.

---

## 3. Writing standards

### 3.1 Structure `[R-POM]`
- {{STRUCTURE_PATTERNS}}

---

## 6. Project specifics for the skills `[R-SKILL]`
> The `init-project-context`, `update-context` and `pre-commit` skills (`.agents/skills/`) are generic: whatever is specific to this repository lives here, and each skill reads its own subsection before acting.

### 6.1 `init-project-context`
1. {{SESSION_START}}
2. Besides the hot part of the 3 files, read `PROJECT_CONTEXT.md` §10.0 (index, tagged `[HOT]`).
3. In the report: measured state ({{STATE_CHECK}}), P0/P1 only by the titles in the `ROADMAP.md` §2 table.

### 6.2 `update-context`
- Counts only in `PROJECT_CONTEXT.md` §1 and `ROADMAP.md` §1; inventory in §10.x; README when it has a coverage/architecture section.
- Sign-off/validation → `LOGS.md` §1 (1 line). Delivery → `LOGS.md` §2 (≤ 3 lines).
- Before closing: {{SESSION_CLOSE}}; `{{LINT_CMD}}`.

### 6.3 `pre-commit`
- Environment flags required at commit time: {{COMMIT_FLAGS}}.
- Branch/PR policy: {{BRANCH_POLICY}}.
- Message: Conventional Commits, {{LANGUAGE}}, {{COMMIT_ATTRIBUTION}}; single quotes inside the message.
- Blocking checks: `{{LINT_CMD}}` green; {{EXTRA_CHECKS}}.

---

<!-- end-hot -->

# On-demand sections (cold) — open through the Map; original numbering preserved

### 1.2.1 Measurement and diagnostic techniques `[R-DIAG]` (cold)
- (no lessons recorded yet — 1 line per lesson: symptom → cause → rule, date, issue/PR)

### 1.7 Inspection tools `[R-TOOLS]`
| Tool | Use |
|---|---|
| {{TOOLS}} | |

### 2.3 Failure signatures (Grep the log/error)
| Symptom | Probable cause |
|---|---|
| (no signatures recorded yet) | |

<!-- QA -->
### 3.3 Mocks and intercepts `[R-MOCK]`
| Rule | Why / symptom |
|---|---|
| (no lessons recorded yet) | |

### 3.4 Minimum schema per route (mocks and fixtures) `[R-SCHEMA]`
| Route / context | Required — pitfall |
|---|---|
| (no records yet) | |

### 3.5 Selectors and synchronization `[R-SEL]`
- Hierarchy: (1) `data-testid`; (2) scoped accessible text; (3) stable partial attribute/class. Tree-coupled selectors are forbidden.
- Static `wait(time)` is forbidden.

### 3.6 Anti-false-positive `[R-AFP]`
- No main assertion only inside an `if`; guarantee test data or assert the empty state explicitly.
<!-- /QA -->

<!-- DEV -->
### 3.7 Architecture and implementation lessons `[R-ARCH]`
| Layer / topic | Rule | Why |
|---|---|---|
| (no lessons recorded yet) | | |
<!-- /DEV -->

## 4. System heuristics `[R-UI]`
### 4.1 {{AREA_1}}
- (no heuristics recorded yet)

## 5. Reports, runner and diagnostics `[R-ERR]`
- {{FAILURE_ARTIFACTS}}

---

## 7. Public README standard `[R-README]`
> One standard for every repository of {{OWNER}} that uses ACF. Changing it means changing it in all of them in the same round, never in one alone. Delete this section only if the project has no public README.

- **Language:** {{README_LANGUAGE}}. A codebase in another language gets a one-line "Language Note" right after the summary line.
- **Title:** `# <emoji> <Project name> — <one-line scope>`. No version in the title: versions live in the Roadmap.
- **Badges** (`style=for-the-badge`, one per line, in this order): (1) live CI status (`img.shields.io/github/actions/workflow/status/<owner>/<repo>/<workflow>.yml?branch=main&label=CI`), only when CI runs on hosted runners — never a static badge that looks like a status; (2) main tool with the version from the manifest; (3) language or runtime; (4) at most 2 differentiators; (5) `AI Governance-ACF` last, linking to `#-ai-agent-governance-agents`.
- **Summary line** under the badges: `> **<N> tests · <M> executions** · <targets> · <one sentence of scope>`. N = canonical count (`PROJECT_CONTEXT.md` §1, `[R-COUNT]`); M only when the suite runs on more than one browser or device. Never "CI green" in text: the badge shows it.
- **Sections, fixed order** (optional ones may be absent, never reordered): `⚡ Executive Summary` → `🔍 Code Tour` → `🏗️ Architecture` → `🧪 Test Distribution` → `🩺 Failure Diagnostics` (optional) → `⚙️ Getting Started` → `🔄 CI/CD` → `🤖 AI Agent Governance (`.agents/`)` → `🔮 Roadmap` (optional) → `👤 Author`. Anything else goes as a `###` inside the closest section.
- **Executive Summary:** table `| Capability | Implementation | Result |`, 5 to 8 rows. Result = a measured fact (count, before → after, threshold) whose source is in `.agents/` or in CI. A number without a measurement is not written.
- **Tone:** facts over adjectives. Never "production-grade", "enterprise-grade", "state-of-the-art", "world-class", "comprehensive", "zero <x>", "self-healing", "ROI".
- **Test Distribution:** one row per spec/feature with its count; the **Total** row equals `PROJECT_CONTEXT.md` §1. The test-by-test inventory stays in `PROJECT_CONTEXT.md`, not in the README.
- **AI Agent Governance:** one paragraph + the 4-file table (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`) + the skills and the docs lint command.
- **Author:** the same block, character for character, in every repository of the owner: {{README_AUTHOR}}. Then one license line that matches the `LICENSE` file (or states that no license is granted).
- **Privacy:** no company, client or product name of a real system, no real URL, host, credential or personal data, no screenshot with real data.
- **Sync (`[R-SYNC]`):** a count change updates the summary line, the Executive Summary and the Test Distribution total in the same turn; the turn summary names any other repository that repeats the number (portfolio index, profile README), never edited from here. Tool version bump → badge. CI change → CI/CD section and badge.
