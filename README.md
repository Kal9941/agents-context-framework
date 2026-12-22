# 🤖 Agents Context Framework (ACF) — Persistent Memory & Governance for AI Coding Agents

[![CI](https://img.shields.io/github/actions/workflow/status/Kal9941/agents-context-framework/ci.yml?branch=main&label=CI&logo=github&style=for-the-badge)](https://github.com/Kal9941/agents-context-framework/actions/workflows/ci.yml)
![Templates](https://img.shields.io/badge/Templates-v2.5.0-blueviolet?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Linter-Node%2018%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
[![Startup Context](https://img.shields.io/badge/Startup%20Context-up%20to%2090%25%20smaller-brightgreen?style=for-the-badge)](#-measured-on-the-production-projects)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

> **9 projects · 2,599 tests** governed (1,187 public and green in CI, 1,412 in private employer suites) · Markdown templates, a memory linter and 4 session skills that give AI coding agents (Claude Code, Cursor, Copilot, Antigravity) a persistent, hot/cold-loaded project memory · startup context 44% to 90% smaller, measured.

---

## ⚡ Executive Summary

| Capability | Implementation | Result |
| :--- | :--- | :--- |
| **Startup context** | Only the hot zone (above `<!-- end-hot -->`) is loaded at boot; cold sections are opened by Grep through the Reading Map | 44% to 90% smaller than loading the whole memory: ~6k–28k tokens instead of up to ~308k ([measured](#-measured-on-the-production-projects)) |
| **Rules that stay citable** | Stable anchors (`[R-*]` rules, `[F-*]` flows) instead of item numbers | Citations survive sections being added or reordered |
| **Decisions that stick** | Append-only `LOGS.md`, read by Grep before creating or restoring anything | Removed tests and superseded patterns are not reintroduced by a later session |
| **Diagnostic discipline** | `[R-DIAG]` circuit breaker: 2 attempts on the same cause, 3 fixes on the same target | The agent stops and asks instead of retrying blindly |
| **Memory linting** | `lint-agents.js`: hot-zone ceilings, marker, line length, unique numbering, leftover placeholders, `LOGS.md` format, delivered items left in the backlog, request-queue drift (acknowledged requests not archived, results left without `Ack`, stale queue summary), `ROADMAP.md` renumbered without a map, missing skill folders, drift (`[R-FRESH]`: stale status, version, session rows) | Covered by 38 tests (plus 5 for the queue watcher and 4 for the project checker); runs in CI on every push and pull request |
| **Session lifecycle** | `init-project-context` → work → `update-context` → `pre-commit` | Each session starts from the same rules and ends with memory, backlog and history in sync |
| **Multi-repository work** | Request queues in each `ROADMAP.md` + the `request-monitor` skill (shell watcher, `Ack` before archiving) | App, backend and test-suite sessions exchange requests without the operator relaying them |
| **Adoption** | Web, API, mobile and desktop test suites, plus product code (Android app, database) on the DEV profile | **2,599 tests** across 9 projects, 1,187 of them public ([list](#-production-implementations)) |

---

## 🔍 Code Tour

* **[templates/AGENTS.md](templates/AGENTS.md):** Operating rules with circuit breaker rules, anti-false positive protocols (`[R-AFP]`), and Arrange-Act-Assert enforcement.
* **[templates/lint-agents.js](templates/lint-agents.js):** Line-based governance script that verifies memory integrity on CI/pre-commit (enforcing Hot Zone size limits, delimiter existence, line lengths, unique section numbering, and filled-in placeholders).
* **[templates/PROJECT_CONTEXT.md](templates/PROJECT_CONTEXT.md):** Canonical system context schema with domain capability matrices and route contract indices.
* **[templates/ROADMAP.md](templates/ROADMAP.md):** Session coordination pattern designed for multi-agent and multi-threaded development workflows.
* **[templates/skills/](templates/skills/):** The three session skills (`init-project-context`, `update-context`, `pre-commit`) and the optional `request-monitor` for projects split across repositories ([`watch-queues.sh`](templates/skills/request-monitor/watch-queues.sh)).

---

## 🏗️ Architecture

### 📌 The problem

Large repositories present 3 failure modes for AI coding agents:
1. **Context Window Exhaustion:** Injecting entire software architecture documents drains token quotas, degrades reasoning performance, and triggers high API billing.
2. **State & Decision Amnesia:** Agents forget previously resolved edge cases, revive intentionally deprecated patterns, or alter stable mock strategies.
3. **Loss of Traceability:** Subsequent agent sessions drift in coding standards, locator hierarchies, and diagnostic workflows.

ACF solves this by establishing an **external, persistent memory architecture** partitioned into four core pillars operating under the **Hot/Cold Context Loading** pattern.

### Hot × cold loading

Every master document within the `.agents/` directory is partitioned using the explicit delimiter `<!-- end-hot -->`:

```mermaid
graph TD
    subgraph "Session Startup (Hot Context: ~6k-28k tokens)"
        H1[AGENTS.md<br/>Operational Checklist & Stable R-* Rules]
        H2[PROJECT_CONTEXT.md<br/>Stack, Contracts & Canonical Indexes]
        H3[ROADMAP.md<br/>Active Backlog & Execution Checkpoints]
    end

    subgraph "On-Demand Lookups (Cold Context: Targeted Grep)"
        F1[AGENTS.md Cold<br/>Mock Lessons, Selector Heuristics]
        F2[PROJECT_CONTEXT.md Cold<br/>Line-by-Line Inventory L: & Business Rules]
        F3[LOGS.md<br/>Delivery Audit Log & Validation History]
    end

    H1 -->|Grep via Reading Map| F1
    H2 -->|Grep via Canonical Index| F2
    H3 -->|Grep via Issue/PR Number| F3
```

* **Hot Zone (Above `<!-- end-hot -->`):** Ingested automatically at session boot. Contains only immutable operational checklists, stable anchor rules (`[R-*]`), active backlog items, and master lookup tables. A cold section whose heading ends with `[HOT]` (e.g. the inventory index) is also loaded at boot.
* **Cold Zone (Below the marker):** In-depth documentation, line-by-line test inventories (`L:`), and historical changelogs. The agent only reads specific cold subsections on-demand using targeted searches (`Grep`) guided by the **Reading Map**.

### 📏 Measured on the production projects

Sizes of `.agents/` (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`) as reported by `lint-agents.js` on 2026-12-10 (the three Save the Stickman repositories on 2026-12-14); tokens estimated at ~4 bytes per token.

| Project | Whole memory | Hot Zone loaded at startup | Saving |
| :--- | ---: | ---: | ---: |
| cypress-enterprise-suite | 1,232 KB (~308k tokens) | 115 KB (~28k tokens) | 90% |
| desktop-appium-delphi-suite | 286 KB (~71k tokens) | 43 KB (~10k tokens) | 84% |
| mobile-appium-cucumber-suite | 230 KB (~57k tokens) | 46 KB (~11k tokens) | 80% |
| playwright-e2e-portfolio | 53 KB (~13k tokens) | 26 KB (~6k tokens) | 50% |
| qa-cypress-portfolio | 50 KB (~12k tokens) | 28 KB (~7k tokens) | 44% |
| selenium-java-cucumber-suite | 49 KB (~12k tokens) | 27 KB (~6k tokens) | 44% |
| app-save-the-stickman *(DEV)* | 116 KB (~29k tokens) | 36 KB (~9k tokens) | 68% |
| appium-save-the-stickman | 81 KB (~20k tokens) | 32 KB (~8k tokens) | 60% |
| db-save-the-stickman *(DEV)* | 52 KB (~13k tokens) | 21 KB (~5k tokens) | 59% |

The Hot Zone grows slowly, while the cold zone (lessons, inventory, history) keeps growing with the project, so the saving increases as the memory matures.

> **Legacy note:** projects created with the earlier pt-BR templates use `<!-- fim-quente -->`, `[QUENTE]` and "## Mapa de leitura". The linter and the skills accept both spellings, so existing projects keep working without migration.

### 🏛️ The 4 files

| File | Purpose | Core Architectural Principle |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **How to work.** Operational rules, diagnostic budgets, locator hierarchies, and error taxonomy. | **Stable anchors (`[R-*]`)**: Rules use permanent identifier tags, preventing broken citations when sections expand. |
| **`PROJECT_CONTEXT.md`** | **What exists.** System architecture, environment contracts, and canonical test inventories (`L:`). | **Single source of truth**: Every test scenario is mapped 1:1 with its exact source code line number. |
| **`ROADMAP.md`** | **What to do.** Prioritized backlog (P0, P1, P2), active tasks, and session safety checkpoints. | **Deterministic checkpoints**: Each session registers its uncommitted changes (§4), preventing collisions across parallel agents; file locks are optional, per project. |
| **`LOGS.md`** | **What happened.** Dated audit log of validations, deliveries, and intentional deletions. | **Immutable record**: Consulted via Grep by issue/PR number; prevents re-implementing decommissioned code. |

### 🧩 Session skills

Three generic skills drive the session lifecycle (a fourth, optional one watches cross-repository queues) on top of `.agents/`. Anything project-specific (session registration, env flags, branch policy, lint command) is not hard-coded in the skills: each one first reads its own subsection in `AGENTS.md` §6 **"Project specifics for the skills"** (`[R-SKILL]`).

```mermaid
graph LR
    A["/init-project-context<br/>open session"] --> B["work<br/>(rules from the hot zone)"]
    B --> C["/update-context<br/>sync .agents/"]
    C --> D["/pre-commit<br/>commit + PR"]
```

| Skill | When to run | What it does |
| :--- | :--- | :--- |
| **`/init-project-context`** | At the start of every session, before the first task. | Reads only the hot zone of `AGENTS.md`, `ROADMAP.md` and `PROJECT_CONTEXT.md` (plus `[HOT]` sections), runs the `[R-SKILL]` startup steps, measures the real state (`.only`/`.skip` in specs, `git status`, locks) and prints a compact report: files and line ranges read, test counts, divergences between docs and code, and P0/P1 backlog titles. Never reads cold sections or `LOGS.md`. |
| **`/update-context`** | At the end of a session (or before closing the tab), after the work is done. | Cleans leftovers (dumps, temp files, throwaway specs), files each outcome in the right place (lesson → topic's cold section; system fact → `PROJECT_CONTEXT.md`; test change → counts + inventory; backlog → table + body; delivery → `LOGS.md`), writes the session's row in `ROADMAP.md` §4 with state and suggested commit, clears its locks and runs the docs lint. |
| **`/pre-commit`** | When you are ready to commit, usually right after `/update-context`. | Checks multi-session coordination (§4 rows, locks, `DO NOT COMMIT yet` states), environment flags and fixture diffs, runs the docs lint (blocking), blocks on any `.only`, drafts a Conventional Commits message from the §4 suggestions checked against `git diff`, then creates a new branch, pushes and opens the PR. Merging stays manual. |
| **`/request-monitor`** *(optional)* | When the project exchanges requests with sibling repositories (app ↔ backend ↔ test suite). | Polls the request queues with `watch-queues.sh`, handles incoming requests that need no operator decision, acts on the answers to its own requests and writes the `Ack`, renews the watch until the operator stops it. See [Multi-repository request queues](#-multi-repository-request-queues-optional). |

#### How to use

1. **Install the skills** where your agent loads them (see [Getting Started](#%EF%B8%8F-getting-started), step 2).
2. **Fill in `AGENTS.md` §6 `[R-SKILL]`** with your project's specifics: session start steps, state checks, closing steps, commit flags, branch policy and lint command.
3. **Run the cycle in each session:**
   ```text
   /init-project-context      # load the hot context and the active rules
   ... work on the task ...
   /update-context            # record lessons, inventory, backlog and history
   /pre-commit                # lint, isolation checks, commit message, branch + PR
   ```
4. **Multiple tabs/agents in parallel:** each session registers its uncommitted files in `ROADMAP.md` §4. A session that closes without committing leaves its row marked `ready to commit` or `DO NOT COMMIT yet: <reason>` with a suggested commit message, so another tab can safely commit later.

### 🔁 Multi-repository request queues (optional)

Some products are split across repositories that each have their own agent session: an app, its backend and the test suite that validates both. Those sessions share no memory, so without a protocol the operator becomes the message bus: copying "the app changed X, please test it" from one tab to another, and losing the context on the way. ACF replaces that with **request queues** written into each repository's `.agents/ROADMAP.md`, plus the `request-monitor` skill that watches them.

```mermaid
graph LR
    APP["app repository<br/>ROADMAP §6: B-NNN, Q-NNN"]
    DB["backend repository<br/>ROADMAP §5–6: F-NNN, S-NNN"]
    QA["test-suite repository<br/>ROADMAP §6: T-NNN"]
    APP -- "F-NNN: needs an RPC/field" --> DB
    DB -- "B-NNN: contract changed, adopt it" --> APP
    APP -- "T-NNN: build + what to validate" --> QA
    QA -- "Q-NNN: bug or missing test id" --> APP
    QA -- "S-NNN: test data" --> DB
```

**How it works**
1. A repository that needs something from another one opens a block in the **receiver's** queue at once (`[R-REQOUT]`): `- **ID:**`, `- **Date / origin:**`, `- **Request:**`, `- **Status:** open`. A DEV change that needs live validation ships an identified build together with a test request (`[R-HANDOFF]`).
2. Each repository's `request-monitor` polls the queues every few seconds with [`watch-queues.sh`](templates/skills/request-monitor/watch-queues.sh). It reports new `open` requests to the receiver and new closing statuses (`done`, `refused`, `passed`, `failed`, `blocked`) to the requester. The script reads only the `ID`/`Status` lines, so the watch costs no tokens until something changes.
3. The receiver triages: it handles the request on its own when no operator decision is needed, and otherwise asks and records the question in the block. Then it closes the request with the result and what was **not** validated.
4. The requester acts on the result and writes `- **Ack:** YYYY-MM-DD` in the block. Only then does the owner archive the request as one line in `LOGS.md` §1. Archiving earlier would hide the closing status from the requester's watcher.
5. Every session reads the queues by `Grep` on the open statuses (`[R-QUEUE]`), never the whole section. Closed history lives in `LOGS.md`, so the startup context stays small as the projects age.
6. **Enforced, not just documented:** the watcher reports an acknowledged block as `acked`, so the owner's monitor archives it at once and the requester stops seeing it. `lint-agents.js` fails the owner's commit while an acknowledged request is still in its queue, fails the requester's commit while one of its results (read through the `Specs:` line of `AGENTS.md` §6.4, when the sibling repository is checked out next to it) has no `Ack`, and fails when the queue summary in the hot part disagrees with the blocks.

**When to use it**
- Two or more repositories with separate agent sessions that depend on each other: contracts (app ↔ API/database), builds to validate (app → test suite), test data (suite → database).
- Work where the operator wants the sessions to move on their own, and step in only for product decisions.
- **Not** for a single repository: its backlog (`ROADMAP.md` §2) is enough. Delete §6 of `ROADMAP.md`, §6.4 of `AGENTS.md` and the skill.

**Why this design**
- **Durable and auditable:** a request, its triage, its result and its acknowledgement are versioned text in git. A chat message is none of those.
- **No relay by the operator:** sessions react to each other through the watcher. The operator is asked only when a decision is really theirs.
- **Token-cheap:** the watcher is a shell loop, not an agent. Open requests are read by `Grep`, and closed ones leave the hot path for `LOGS.md`. On the production projects this cut the queue text read at session start from about 9–18 KB per repository to a few hundred bytes.
- **Safe in automatic mode:** the skill never commits, never edits another repository's statuses (only its own `Ack`), never prints secrets and always reports what it could not validate.

---

## 🧪 Test Distribution

### Linter self-tests

[`test/watch-queues.test.js`](test/watch-queues.test.js): 5 tests pin the queue watcher (filter by prefix and status, multi-word statuses, pt-BR queues, `acked` blocks, malformed spec).

[`test/check-projects.test.js`](test/check-projects.test.js): 4 tests pin the project checker (current copies, outdated copies, linter location, lint problems).

[`test/lint-agents.test.js`](test/lint-agents.test.js): 38 tests pin the linter's checks (marker, hot ceilings, `[HOT]` sections, line length, numbering, placeholders, legacy pt-BR spellings, `LOGS.md` dates/order/size, delivered items still in the backlog, request queues and their summary, `ROADMAP map`, skill paths, version header, status freshness, leftover session rows, required anchors, lint on CI). `npm run docs:lint` checks the templates themselves in `--template` mode (placeholders allowed).

### 🌟 Production implementations

ACF governs **2,599 automated tests across 9 projects** (web, API, mobile and desktop test suites, plus an Android app and its database on the DEV profile). **1,187** are in public repositories, each with green CI; **1,412** are in employer suites (🔒) described in case studies:

| Project | Tests | Stack & scope |
| :--- | ---: | :--- |
| **[cypress-enterprise-suite](https://github.com/Kal9941/qa-automation-case-studies#1--web-crm-platform--e2e-api-contracts--load)** 🔒 | 1,190 | Web E2E and API contract tests for a React SPA + REST API (Cypress, k6, Zod, Strategy Pattern mocks). |
| **[db-save-the-stickman](https://github.com/Kal9941/db-save-the-stickman)** | 417 | *DEV profile.* Supabase/Postgres backend of an Android hangman game: RLS, game RPCs, daily word, rankings, streak, anti-farm and account deletion, covered by pgTAP and `node:test` (Supabase CLI, Postgres, pgTAP). |
| **[app-save-the-stickman](https://github.com/Kal9941/app-save-the-stickman)** | 398 | *DEV profile.* Android hangman game: unit tests of the shared game logic and the app layer (Kotlin, Jetpack Compose, Supabase). |
| **[mobile-appium-cucumber-suite](https://github.com/Kal9941/qa-automation-case-studies#2--native-android-app--jetpack-compose)** 🔒 | 198 | Android Compose scenarios against a real backend (Appium, UiAutomator2, WebdriverIO, Cucumber BDD). |
| **[playwright-e2e-portfolio](https://github.com/Kal9941/playwright-e2e-portfolio)** | 159 | Web E2E, API, BDD and framework self-tests; 327 executions across Chromium, Firefox, WebKit and 2 emulated phones (Playwright, TypeScript, Zod contracts, failure classifier and trace). |
| **[selenium-java-cucumber-suite](https://github.com/Kal9941/selenium-java-cucumber-suite)** | 87 | Web E2E, API and unit tests; 171 executions across Chrome, Firefox and Edge (Selenium 4, Java 21, Cucumber, REST Assured, JSON Schema, WebDriver BiDi). |
| **[qa-cypress-portfolio](https://github.com/Kal9941/qa-cypress-portfolio)** | 70 | Web E2E and REST API in BDD, plus a legacy `it()` mirror (Cypress, Cucumber, POM, Faker.js, k6). |
| **[appium-save-the-stickman](https://github.com/Kal9941/appium-save-the-stickman)** | 56 | Android E2E of the hangman game against the real `dev` database, no mocks (Appium 3, WebdriverIO, Cucumber, UiAutomator2). |
| **[desktop-appium-delphi-suite](https://github.com/Kal9941/qa-automation-case-studies#3--legacy-windows-erp--win32--delphi-vcl)** 🔒 | 24 | Legacy Win32/Delphi VCL desktop automation, including formula calculation checks (Appium, Windows Driver, WebdriverIO, Cucumber BDD). |
| *Public, CI on every repository* | *1,187* | 268 UI end-to-end (web + Android), 29 API contract, 500 unit, 390 database assertions (pgTAP) |
| *Private, employer (🔒)* | *1,412* | described in the [case studies](https://github.com/Kal9941/qa-automation-case-studies) |
| **Total** | **2,599** | |

Counts are the canonical static counts recorded in each project's `.agents/PROJECT_CONTEXT.md` §1; browser and device executions are higher. 🔒 = built for an employer: the repository is private and the link opens its [case study](https://github.com/Kal9941/qa-automation-case-studies). The three Save the Stickman repositories are the reference implementation of the [multi-repository request queues](#-multi-repository-request-queues-optional): app, database and test suite exchange requests through `request-monitor`.

---

## ⚙️ Getting Started

### 1. Copy the templates into your project
```bash
cp -r templates/ .agents/
```
Then replace every `{{PLACEHOLDER}}` with your project's values (the linter fails while any remain). In `AGENTS.md`, pick the profile: keep the `<!-- QA -->` blocks (§0.2 `[R-CHECK-QA]` and §3.3–§3.6) for a test suite, the `<!-- DEV -->` blocks (§0.3 `[R-CHECK-DEV]` and §3.7) for code that ships, or both. §0 itself applies to every project.

### 2. Register the skills with your agent
The session skills live in `.agents/skills/`, but each tool loads skills from its own folder. For Claude Code:
```bash
mkdir -p .claude/skills && cp -r .agents/skills/* .claude/skills/
```
For other agents, point their rules/commands mechanism to the same `SKILL.md` files. Keep `.agents/skills/` as the source of truth and re-copy after editing.

### 3. Add the memory linter
Add the governance script to your `package.json` to enforce memory rules on pre-commit or CI:
```json
{
  "scripts": {
    "docs:lint": "node .agents/lint-agents.js"
  }
}
```

The linter validates:
- Presence and uniqueness of the `<!-- end-hot -->` marker.
- Hot Zone size ceilings per file, counting `[HOT]` sections below the marker (preventing context bloating).
- Maximum single-line character length, 1,000 by default (preventing streaming truncation).
- Unique section numbering (so `Grep '^### 3.3'` always lands on one section).
- No leftover `{{PLACEHOLDER}}` values.
- No drift (`[R-FRESH]`): version header, `ROADMAP.md` older than `LOGS.md`, session rows already committed, missing anchors, no CI step running the lint.

### 4. Track the template version
`AGENTS.md` records the template version it came from (`ACF template: vX.Y.Z`). Before upgrading a project, read the entries above that version in [CHANGELOG.md](CHANGELOG.md); major versions list their breaking changes and upgrade path. The linter fails while the header and its own version differ.

With several projects next to each other, `npm run check:projects` in this repository lists the ones whose linter, skills or memory are behind (read-only; `-- <folder>` for another folder).

---

## 🔄 CI/CD

[`ci.yml`](.github/workflows/ci.yml) runs on every push and pull request: `npm run docs:lint` (templates in `--template` mode) and `npm test` (linter self-tests), on Node 22.

---

## 👤 Author

**Klismam Monteiro** — QA Automation Engineer
* **LinkedIn:** [klismam-monteiro](https://www.linkedin.com/in/klismam-monteiro-17bb37201)
* **GitHub:** [@Kal9941](https://github.com/Kal9941)
* **Email:** [klismammonteiro1994@gmail.com](mailto:klismammonteiro1994@gmail.com)

**License:** distributed under the MIT License — see [LICENSE](LICENSE).
