# 🤖 Agents Context Framework (ACF) — Persistent Memory & Governance for AI Coding Agents

[![CI](https://img.shields.io/github/actions/workflow/status/Kal9941/agents-context-framework/ci.yml?branch=main&label=CI&logo=github&style=for-the-badge)](https://github.com/Kal9941/agents-context-framework/actions/workflows/ci.yml)
![Templates](https://img.shields.io/badge/Templates-v2.11.0-blueviolet?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Linter-Node%2018%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
[![Startup Context](https://img.shields.io/badge/Startup%20Context-up%20to%2087%25%20smaller-brightgreen?style=for-the-badge)](#-measured-on-the-production-projects)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

> **10 projects · 3,091 tests** governed (1,679 public and green in CI, 1,412 in private employer suites) · Markdown templates, a memory linter and 4 session skills that give AI coding agents (Claude Code, Cursor, Copilot, Antigravity) a persistent, hot/cold-loaded project memory · startup context 53% to 87% smaller, measured.

---

## ⚡ Executive Summary

| Capability | Implementation | Result |
| :--- | :--- | :--- |
| **Startup context** | Only the hot zone (above `<!-- end-hot -->`) is loaded at boot; cold sections are opened by Grep through the Reading Map | 53% to 87% smaller than loading the whole memory: ~8k–43k tokens instead of up to ~323k ([measured](#-measured-on-the-production-projects)) |
| **Rules that stay citable** | Stable anchors (`[R-*]` rules, `[F-*]` flows) instead of item numbers | Citations survive sections being added or reordered |
| **Decisions that stick** | Dated `LOGS.md`, read by Grep before creating or restoring anything | Removed tests and superseded patterns are not reintroduced by a later session |
| **Diagnostic discipline** | `[R-DIAG]` circuit breaker: 2 attempts on the same cause, 3 fixes on the same target | The agent stops and asks instead of retrying blindly |
| **Memory linting** | `lint-agents.js`: hot-zone ceilings, marker, line length, unique numbering, leftover placeholders, `LOGS.md` format, delivered items left in the backlog, request-queue drift (acknowledged requests not archived, results left without `Ack`, stale queue summary), `ROADMAP.md` renumbered without a map, missing skill folders, drift (`[R-FRESH]`: stale status, version, session rows), test count that differs between documents (`[R-COUNT]`) | Covered by 70 tests (plus 8 for the queue watcher, 11 for the project checker and the sync, 28 for the guards, 2 for the changelog and 1 for this README); runs in CI on every push and pull request |
| **Guards** | `ask-destructive.js` (hook: the agent asks before commands that lose work or data), `check-tests.js` (CI: lists existing tests changed, deleted or skipped) and `check-commits.js` (CI: commit messages and PR title) | Three rules written instructions alone do not hold: `[R-DESTRUCT]`, `[R-TESTGUARD]` and `[R-COMMIT]` |
| **Session lifecycle** | `init-project-context` → work → `update-context` → `pre-commit` | Each session starts from the same rules and ends with memory, backlog and history in sync |
| **Multi-repository work** | Request queues in each `ROADMAP.md` + the `request-monitor` skill (shell watcher, `Ack` before archiving) | App, backend and test-suite sessions exchange requests without the operator relaying them |
| **Adoption** | Web, API, mobile and desktop test suites, plus product code (Android app, database, API) on the DEV profile | **3,091 tests** across 10 projects, 1,679 of them public ([list](#-production-implementations)) |

---

## 🔍 Code Tour

* **[templates/AGENTS.md](templates/AGENTS.md):** Operating rules with circuit breaker rules, anti-false positive protocols (`[R-AFP]`) and the canonical flows.
* **[templates/lint-agents.js](templates/lint-agents.js):** Line-based governance script that verifies memory integrity on CI/pre-commit (enforcing Hot Zone size limits, delimiter existence, line lengths, unique section numbering, and filled-in placeholders).
* **[templates/guards/](templates/guards/):** Optional mechanical backing for three rules: a Claude Code hook that asks before destructive commands, a check that lists changes to existing tests and a check of the commit messages.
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
    subgraph "Session Startup (Hot Context: ~13k-75k tokens)"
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

### How a cold section is opened

At the top of `AGENTS.md` and `PROJECT_CONTEXT.md`, in the hot zone, the **Reading Map** lists the cold sections. Its "Read when" column is the trigger: **no trigger, no read**. Three rows of the [`AGENTS.md` template](templates/AGENTS.md):

| Section (cold) | What it answers | Read when |
| :--- | :--- | :--- |
| §2.3 Failure signatures | what each recurring message/symptom means | `[F-FAIL]`, with the failure log at hand |
| §3.3 `[R-MOCK]` | lessons on mocks, intercepts, timing | before writing or changing any mock; `[F-FAIL]` on assertion/timeout |
| §7 `[R-README]` | public README standard | before editing `README.md`; a test count, tool version or CI change |

For a task that changes a mock, the agent:

1. finds the trigger in the Map: §3.3;
2. locates the heading with `Grep '^#+ 3.3'`;
3. reads from that line to the next heading, and nothing else.

| Policy | Rule |
| :--- | :--- |
| **Always opened** | The contract of a route or interface (`PROJECT_CONTEXT.md` §8), before writing against it. The topic's sections, before creating or changing a test or feature, plus a `Grep` in `LOGS.md` for something removed on purpose (`[F-CREATE]`). The sections the Map ties to a symptom, before proposing a fix (`[F-FAIL]`). |
| **Never read at startup** | Cold sections without `[HOT]`, `LOGS.md`, line-by-line inventories and whole request queues. |
| **Opened by search, not by the Map** | A backlog item by its ID (`Grep "#### P1-01"` in `ROADMAP.md`), history by issue or PR number in `LOGS.md`, open requests by status. |
| **Where a new lesson goes** | Into the cold section of its topic, never into the hot zone. A topic with no section gets the section **and** its row in the Map. |

**What is enforced:** the linter fails on a missing marker or Map, a numbered cold section with no row in the Map, a row that points to no section, repeated section numbers, lines too long for `Grep` and a hot zone over its ceiling. It cannot tell whether the agent opened a section when it should have: that depends on the agent following the Map, so write each trigger as a concrete moment ("before changing any mock"), not as a topic.

### 📏 Measured on the production projects

Sizes of `.agents/` (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`) measured on 2026-12-22 with the same rule as `lint-agents.js` (hot = above the marker + `[HOT]` sections); tokens estimated at 2.3 characters per token, the median of 106 reads of these files in Claude Code sessions (Markdown with identifiers and tables costs more than the usual 4).

| Project | Whole memory | Hot Zone loaded at startup | Saving |
| :--- | ---: | ---: | ---: |
| cypress-enterprise-suite | 1,262 KB (~562k tokens) | 169 KB (~75k tokens) | 87% |
| desktop-appium-delphi-suite | 298 KB (~133k tokens) | 49 KB (~22k tokens) | 84% |
| mobile-appium-cucumber-suite | 240 KB (~107k tokens) | 47 KB (~21k tokens) | 80% |
| app-save-the-stickman *(DEV)* | 167 KB (~74k tokens) | 42 KB (~19k tokens) | 75% |
| playwright-e2e-suite | 106 KB (~47k tokens) | 44 KB (~20k tokens) | 58% |
| appium-save-the-stickman | 104 KB (~46k tokens) | 39 KB (~17k tokens) | 63% |
| db-save-the-stickman *(DEV)* | 85 KB (~38k tokens) | 33 KB (~15k tokens) | 61% |
| cypress-bdd-suite | 81 KB (~36k tokens) | 38 KB (~17k tokens) | 53% |
| selenium-java-cucumber-suite | 76 KB (~34k tokens) | 33 KB (~15k tokens) | 56% |
| pytest-wallet-api-suite *(DEV)* | 70 KB (~31k tokens) | 30 KB (~13k tokens) | 57% |

The largest memories save the most: the cold zone (lessons, inventory, history) grows with the project, while the Hot Zone has a ceiling.

Until v2.8.0 the linter, and the numbers published here, missed `[HOT]` sections whose tag is in backticks, so earlier figures (up to 91%) were too good.

> **Legacy note:** projects created with the earlier pt-BR templates use `<!-- fim-quente -->`, `[QUENTE]` and "## Mapa de leitura". The linter and the skills accept both spellings, so existing projects keep working without migration.

### 🏛️ The 4 files

| File | Purpose | Core Architectural Principle |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **How to work.** Operational rules, diagnostic budgets, locator hierarchies, and error taxonomy. | **Stable anchors (`[R-*]`)**: Rules use permanent identifier tags, preventing broken citations when sections expand. |
| **`PROJECT_CONTEXT.md`** | **What exists.** System architecture, environment contracts, and canonical test inventories (`L:`). | **Single source of truth**: Every test scenario is mapped 1:1 with its exact source code line number. |
| **`ROADMAP.md`** | **What to do.** Prioritized backlog (P0, P1, P2), active tasks, and session safety checkpoints. | **Deterministic checkpoints**: Each session registers its uncommitted changes (§4), preventing collisions across parallel agents; file locks are optional, per project. |
| **`LOGS.md`** | **What happened.** Dated audit log of validations, deliveries, and intentional deletions. | **Permanent record**: Consulted via Grep by issue/PR number; prevents re-implementing decommissioned code. |

### 📜 The rules, one by one

A summary of the always-check lists in [`templates/AGENTS.md`](templates/AGENTS.md), which has the full wording. Every project gets the first group, plus its profile: **QA** for test suites, **DEV** for code that ships.

<details>
<summary><b>Every project (§0): 30 rules</b></summary>

| Rule | What it asks | What it prevents |
| :--- | :--- | :--- |
| `[R-START]` | Every session starts by loading the project memory. | Work begins without knowing the rules in force. |
| `[R-SKILL]` | Project specifics live in one section the generic skills read. | Skills hard-coded for one repository. |
| `[R-SKILL-MANUAL]` | `update-context` and `pre-commit` run only when the operator asks. | Closing steps nobody requested. |
| `[R-ASK]` | Decisions go through the question tool, with a recommended option. | A question lost in the middle of a reply. |
| `[R-READ]` | Read an issue with all its comments and linked PRs. | Missing a decision made in a comment. |
| `[R-ISSUE]` | The issue number comes from the operator, never inferred. | Work logged on the wrong issue. |
| `[R-EVID]` | Log, error or real code before writing code. | Guessing. |
| `[R-CRIT]` | Assess the operator's suggestion before implementing it. | Agreeing by default. |
| `[R-PLAN]` | Architecture changes need an approved plan. | A redesign discovered in the diff. |
| `[R-ONLY]` | Isolation and temporary skip marks are never committed. | CI running one test and showing green. |
| `[R-COUNT]` | One canonical number: one per test case of every type, never per browser or device. Each line that states it has an invisible `<!-- R-COUNT -->` anchor, and the lint compares them all. | Inflated or conflicting counts, and a copy of the number that nobody updates. |
| `[R-RESULT]` | A run is reported as command + passed / failed / skipped / flaky / not run. | "All green" when nothing ran. |
| `[R-TESTGUARD]` | An existing test changes only for a stated reason. Backed by [`check-tests.js`](templates/guards/check-tests.js). | Tests bent until they pass. |
| `[R-DESTRUCT]` | Destructive operations need an OK for that exact target, unless nothing is lost (temporary folders, build output, a local database rebuilt from migrations). Backed by [`ask-destructive.js`](templates/guards/ask-destructive.js). | Lost work or data. |
| `[R-REUSE]` | Search for an existing function, page object or step before creating one. | Duplicated code. |
| `[R-DEPS]` | Confirm a new dependency in the official registry, pin it, name it. | Invented, malicious or needless packages. |
| `[R-DIAG]` | 2 attempts on the same cause or 3 fixes on the same target, then stop and ask. | Endless blind retries. |
| `[R-CAUSE]` | Separate a real bug from a test or environment error. | "Fixing" the wrong side. |
| `[R-REPORT]` | A failure is reported with category, evidence, ranked causes, action and impact. | "It seems that…". |
| `[R-QUEUE]` | Requests between repositories have a status, an `Ack` and an archive. | Requests that stay open forever. |
| `[R-REQOUT]` | Need something from another repository? Open a request there. | Local workarounds. |
| `[R-BACKLOG]` | A delivered or obsolete item leaves the backlog in the same turn. | A roadmap that lists finished work. |
| `[R-FRESH]` | No fact outlives its source. Enforced by the linter. | Stale status, versions and session rows. |
| `[R-CHECKLIST]` | Status is answered from the files, never from the conversation. | Outdated answers. |
| `[R-SYNC]` | Documentation changes in the same turn as the code. | Docs that drift. |
| `[R-TOUCHED]` | Every turn ends with the list of what changed. | Silent edits. |
| `[R-COMMENT]` | One language for code, comments and docs. | Mixed languages. |
| `[R-COMMIT]` | Conventional Commits, with the project's attribution policy. | Unreadable history. |
| `[R-COMMITOK]` | Commit and push only with express approval. | Unreviewed commits. |
| `[R-PRIVATE]` | No secret, personal data or dump is tracked or staged. | Leaks. |

</details>

<details>
<summary><b>QA profile (§0.2): 15 rules</b></summary>

| Rule | What it asks | What it prevents |
| :--- | :--- | :--- |
| `[R-REAL]` | The real system gives selectors, shape and timing; the expected result comes from the requirement. | Tests that protect a bug. |
| `[R-SEL]` | Follow the declared selector hierarchy; a replaced locator must be the same element. | Brittle tests, and "healed" ones clicking the wrong button. |
| `[R-AFP]` | Check the effect the user cares about, and see the assertion fail once. | Tests that cannot fail. |
| `[R-FLAKY]` | A pass on retry is flaky, not passed; find the cause. | Retries hiding product defects. |
| `[R-SCOPE]` | Run only what the task touches, plus the dependents of a shared file. | Hours of needless regression, or silent breakage. |
| `[R-TRIAGE]` | Tests to write are approved first, each with the risk it covers. | Volume without value. |
| `[R-LOCK]` | One test awaiting validation blocks the next. | A pile of unvalidated tests. |
| `[R-SCRATCH]` | Throwaway diagnostics stay out of the suite and are deleted. | Debug files in the repository. |
| `[R-TIMELESS]` | A test creates its data, runs in any order and resets shared state first. | Order dependence and expired records. |
| `[R-DATA]` | Names, users and values come from shared modules. | Literals scattered through the steps. |
| `[R-ARTIFACT]` | Test only an identified build. | Results nobody can trace to a version. |
| `[R-FINDING]` | A defect is recorded with evidence; its test keeps asserting the required behavior. | Defects normalized by a green test. |
| `[R-COVERAGE]` | Every feature has a test or a dated gap. | Unknown holes. |
| `[R-TEST-ID]` | Cite a test as file › suite › title. | Ambiguous references. |
| `[R-WHO]` | List the tests touched, active marks and leftovers. | Residue left behind. |

</details>

<details>
<summary><b>DEV profile (§0.3): 12 rules</b></summary>

| Rule | What it asks | What it prevents |
| :--- | :--- | :--- |
| `[R-TDD]` | A fix carries a test seen failing first; a feature covers its criteria, an error path and the denied path. | Regressions and ritual testing. |
| `[R-ERRPATH]` | Never swallow an error or return a silent default. | Failures that look like success. |
| `[R-GATES]` | Checks are green on the final diff, the same ones CI runs. | "Done" without proof. |
| `[R-CONTRACT]` | A contract change is recorded and announced to its consumers. | Broken integrations. |
| `[R-SEC]` | No secrets in the repository; the client is untrusted. | Leaks and missing validation. |
| `[R-TESTID]` | UI elements used by automation keep a stable id. | Suites broken by a rename. |
| `[R-REALENV]` | Validate flows in the real development environment. | Works only against the mock. |
| `[R-ENV]` | Shared environment after local gates; production only on request; applied migrations are never edited. | Accidental production changes. |
| `[R-VERSION]` | Whatever ships bumps the version. | Two builds with the same number. |
| `[R-UISTD]` | Reuse the design-system components. | One-off styles. |
| `[R-QACHECK]` | Do not deploy over a running test session. | False failures. |
| `[R-HANDOFF]` | A change that needs live validation goes with a build and a test request. | Changes nobody tests. |

</details>

The sources behind the v2.6.0 rules (studies, vendor documentation, user reports) are linked in the [CHANGELOG](CHANGELOG.md).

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
| **`/pre-commit`** | When you are ready to commit, usually right after `/update-context`. | Checks multi-session coordination (§4 rows, locks, `DO NOT COMMIT yet` states), environment flags and fixture diffs, runs the docs lint (blocking), blocks on any `.only`, drafts a Conventional Commits message from the §4 suggestions checked against `git diff`, then creates a new branch, pushes and opens the PR. The merge follows the project's merge policy. |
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
2. Each repository's `request-monitor` polls the queues every few seconds with [`watch-queues.sh`](templates/skills/request-monitor/watch-queues.sh). It reports new `open` requests to the receiver and new results (`done`, `refused`, `passed`, `failed`, or `blocked`, which is still pending) to the requester. The script reads only the `ID`/`Status` lines, so the watch costs no tokens until something changes.
3. The receiver triages: it handles the request on its own when no operator decision is needed, and otherwise asks and records the question in the block. Then it closes the request with the result and what was **not** validated.
4. The requester acts on the closing result and writes `- **Ack:** YYYY-MM-DD` in the block (without the date it does not count, and a `blocked` request gets none). Only then does the owner archive the request as one line in `LOGS.md` §1. Archiving earlier would hide the closing status from the requester's watcher.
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

[`test/watch-queues.test.js`](test/watch-queues.test.js): 8 tests pin the queue watcher (filter by prefix and status, multi-word statuses, pt-BR queues, `acked` blocks, undated `Ack`, malformed spec).

[`test/check-projects.test.js`](test/check-projects.test.js): 7 tests pin the project checker (current copies, outdated copies, optional guards, linter location, lint problems).

[`test/guards.test.js`](test/guards.test.js): 28 tests pin the guards (context warning, commit messages, destructive and everyday commands, temporary folders, text that only mentions a command, local and remote databases, changed, deleted, skipped and renamed tests, unknown base).

[`test/changelog.test.js`](test/changelog.test.js): 2 tests keep the history of the agent rules complete (every version has its section, every rule of the template is recorded).

[`test/readme.test.js`](test/readme.test.js): 1 test keeps [the rules section](#-the-rules-one-by-one) in step with the template.

[`test/lint-agents.test.js`](test/lint-agents.test.js): 70 tests pin the linter's checks (missing files, marker, Reading Map × cold sections, code fences, hot ceilings, `[HOT]` sections, line length, numbering, placeholders, legacy pt-BR spellings, `LOGS.md` dates/order/size, delivered items still in the backlog, request queues and their summary, `ROADMAP map`, skill paths, version header, status freshness, leftover session rows, required anchors, lint on CI, test count and its anchors, dates, empty triggers, guards nothing calls). `npm run docs:lint` checks the templates themselves in `--template` mode (placeholders allowed).

### 🌟 Production implementations

ACF governs **3,091 automated tests across 10 projects** (web, API, mobile and desktop test suites, plus an Android app, its database and a REST API on the DEV profile). **1,679** are in public repositories, each with green CI; **1,412** are in employer suites (🔒) described in case studies:

| Project | Tests | Stack & scope |
| :--- | ---: | :--- |
| **[cypress-enterprise-suite](https://github.com/Kal9941/qa-automation-case-studies#1--web-crm-platform--e2e-api-contracts--load)** 🔒 | 1,190 | Web E2E and API contract tests for a React SPA + REST API (Cypress, k6, Zod, Strategy Pattern mocks). |
| **[db-save-the-stickman](https://github.com/Kal9941/db-save-the-stickman)** | 447 | *DEV profile.* Supabase/Postgres backend of an Android hangman game: RLS, game RPCs, daily word, rankings, streak, anti-farm and account deletion, covered by pgTAP and `node:test` (Supabase CLI, Postgres, pgTAP). |
| **[app-save-the-stickman](https://github.com/Kal9941/app-save-the-stickman)** | 425 | *DEV profile.* Android hangman game: unit tests of the shared game logic and the app layer (Kotlin, Jetpack Compose, Supabase). |
| **[mobile-appium-cucumber-suite](https://github.com/Kal9941/qa-automation-case-studies#2--native-android-app--jetpack-compose)** 🔒 | 198 | Android Compose scenarios against a real backend (Appium, UiAutomator2, WebdriverIO, Cucumber BDD). |
| **[pytest-wallet-api-suite](https://github.com/Kal9941/pytest-wallet-api-suite)** | 316 | *DEV profile.* Wallet and transfers REST API and its suite: unit, integration, API, contract, UI, property and fuzz tests; 612 executions with parametrized cases (FastAPI, PostgreSQL, pytest, Testcontainers, Schemathesis). |
| **[playwright-e2e-suite](https://github.com/Kal9941/playwright-e2e-suite)** | 173 | Web E2E, API, BDD and framework self-tests; 351 executions across Chromium, Firefox, WebKit and 2 emulated phones (Playwright, TypeScript, Zod contracts, failure classifier and trace). |
| **[selenium-java-cucumber-suite](https://github.com/Kal9941/selenium-java-cucumber-suite)** | 155 | Web E2E, accessibility, visual, API and unit tests; 312 executions across Chrome, Firefox and Edge (Selenium 4, Java 21, Cucumber, REST Assured, JSON Schema, WebDriver BiDi). |
| **[cypress-bdd-suite](https://github.com/Kal9941/cypress-bdd-suite)** | 92 | Web E2E, REST API, accessibility and visual tests in BDD, plus a legacy `it()` suite; 209 executions across Chrome, Firefox and Edge (Cypress, Cucumber, axe, Allure, k6). |
| **[appium-save-the-stickman](https://github.com/Kal9941/appium-save-the-stickman)** | 71 | Android E2E of the hangman game against the real `dev` database, no mocks (Appium 3, WebdriverIO, Cucumber, UiAutomator2). |
| **[desktop-appium-delphi-suite](https://github.com/Kal9941/qa-automation-case-studies#3--legacy-windows-erp--win32--delphi-vcl)** 🔒 | 24 | Legacy Win32/Delphi VCL desktop automation, including formula calculation checks (Appium, Windows Driver, WebdriverIO, Cucumber BDD). |
| *Public, CI on every repository* | *1,679* | 373 UI end-to-end (web + Android), 253 API and contract, 602 unit, 31 integration, 420 database assertions (pgTAP) |
| *Private, employer (🔒)* | *1,412* | described in the [case studies](https://github.com/Kal9941/qa-automation-case-studies) |
| **Total** | **3,091** | |

Counts are the canonical counts recorded in each project's `.agents/PROJECT_CONTEXT.md` §1 (public ones on 2026-12-23); browser and device executions are higher. 🔒 = built for an employer: the repository is private and the link opens its [case study](https://github.com/Kal9941/qa-automation-case-studies). The three Save the Stickman repositories are the reference implementation of the [multi-repository request queues](#-multi-repository-request-queues-optional): app, database and test suite exchange requests through `request-monitor`.

---

## ⚙️ Getting Started

### 1. Copy the templates into your project
```bash
cp -r templates/ .agents/
```
Move `.agents/root/AGENTS.md` to the root of the project (`mv .agents/root/AGENTS.md . && rmdir .agents/root`): it only points to `.agents/`, for the tools that read a root `AGENTS.md` on their own. If the project already has one, or a `CLAUDE.md`, add those lines to it.

Then replace every `{{PLACEHOLDER}}` with your project's values (the linter fails while any remain). In `AGENTS.md`, pick the profile: keep the `<!-- QA -->` blocks (§0.2 `[R-CHECK-QA]` and §3.3–§3.6) for a test suite, the `<!-- DEV -->` blocks (§0.3 `[R-CHECK-DEV]` and §3.7) for code that ships, or both. §0 itself applies to every project.

### 2. Register the skills with your agent
The session skills live in `.agents/skills/`, but each tool loads skills from its own folder. For Claude Code:
```bash
mkdir -p .claude/skills && cp -r .agents/skills/* .claude/skills/
```
For other agents, point their rules/commands mechanism to the same `SKILL.md` files. Keep `.agents/skills/` as the source of truth and re-copy after editing. Skills installed for the user (`~/.claude/skills`) are updated with `npm run sync:projects -- --global --write`, in this repository.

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
- The four files exist, each with one `<!-- end-hot -->` marker (except `LOGS.md`).
- Every numbered cold section of `AGENTS.md` and `PROJECT_CONTEXT.md` has a row in the Reading Map, and every row points to a section that exists.
- Hot Zone size ceilings per file, counting `[HOT]` sections below the marker (preventing context bloating).
- Maximum single-line character length, 1,000 by default (preventing streaming truncation).
- Unique section numbering (so `Grep '^### 3.3'` always lands on one section).
- No leftover `{{PLACEHOLDER}}` values.
- No drift (`[R-FRESH]`): version header, `ROADMAP.md` older than `LOGS.md`, session rows already committed, missing anchors, no CI step running the lint.
- One test count (`[R-COUNT]`): the Total row of `PROJECT_CONTEXT.md` §1, `ROADMAP.md` §1, the README and every other line with a `<!-- R-COUNT -->` anchor say the same number.

### 4. Install the guards (optional, recommended)
- **Destructive commands** (`[R-DESTRUCT]`), Claude Code, in `.claude/settings.json`. The agent stops and asks before `git reset --hard`, force-push, `rm -r`, `DROP TABLE` and similar, but not for temporary folders, build output, a local `supabase db reset` or text that only mentions a command:
  ```json
  {
    "hooks": {
      "PreToolUse": [
        {
          "matcher": "Bash|PowerShell",
          "hooks": [
            { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.agents/guards/ask-destructive.js"] }
          ]
        }
      ]
    }
  }
  ```
  It matches known patterns and is not a sandbox: keep production credentials away from the agent and backups tested.
- **Long sessions**, Claude Code, in the same `hooks` object. The operator, not the model, gets a message when the context passes 200k tokens and at every 100k after that, because every answer reads all of it again:
  ```json
  "UserPromptSubmit": [
    { "hooks": [ { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.agents/guards/warn-context.js"] } ] }
  ]
  ```
- **Commit messages** (`[R-COMMIT]`), CI on pull requests with full history: `node .agents/guards/check-commits.js origin/<target branch>`, with `PR_TITLE` and `PR_BODY` in the environment ([example](.github/workflows/ci.yml)). It fails on a header that is not a Conventional Commit and on an AI attribution (`--allow-attribution` accepts it).
- **Existing tests** (`[R-TESTGUARD]`), any CI, on pull requests with full history (`fetch-depth: 0`): `node .agents/guards/check-tests.js origin/<target branch>`. It warns; add `--strict` to fail. The docs lint warns about a guard that is installed and never called.

### 5. Choose the merge policy
The first `/init-project-context` in a project asks how pull requests are merged and records the answer in `AGENTS.md` §6.3; it never asks again. To change it later, edit the line.

| `**Merge policy:**` | Who merges |
| :--- | :--- |
| `auto-on-green` | The agent, once CI is green and nothing is pending. A PR with no CI check waits for the operator. |
| `manual` | Always the operator. |
| your own rule | As written, in one sentence. |

### 6. Track the template version
`AGENTS.md` records the template version it came from (`ACF template: vX.Y.Z`). Before upgrading a project, read the entries above that version in [CHANGELOG.md](CHANGELOG.md); major versions list their breaking changes and upgrade path. The linter fails while the header and its own version differ.

With several projects next to each other, `npm run check:projects` in this repository lists the ones whose linter, skills or memory are behind (read-only; `-- <folder>` for another folder), and also the outdated skills in `~/.claude/skills` and the test counts another README publishes. `npm run sync:projects` shows which copies it would update and `-- --write` updates them; it never commits and never touches the memory files.

---

## 🔄 CI/CD

[`ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and every pull request: `npm run docs:lint` (templates in `--template` mode) and `npm test` (linter, watcher, checker and guard tests), on Node 22. Pull requests also run `check-commits.js` (commit messages and PR title) and `check-tests.js`, which lists the existing tests they change (warning only).

---

## 👤 Author

**Klismam Monteiro** — QA Automation Engineer
* **LinkedIn:** [klismam-monteiro](https://www.linkedin.com/in/klismam-monteiro-17bb37201)
* **GitHub:** [@Kal9941](https://github.com/Kal9941)
* **Email:** [klismammonteiro1994@gmail.com](mailto:klismammonteiro1994@gmail.com)

**License:** distributed under the MIT License — see [LICENSE](LICENSE).
