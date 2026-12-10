# 🤖 Agents Context Framework (ACF)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![AI Engineering](https://img.shields.io/badge/AI%20Engineering-Agent%20Memory%20%26%20Governance-blueviolet?style=for-the-badge)](#)
[![Hot/Cold Context](https://img.shields.io/badge/Architecture-Hot%2FCold%20Context%20Loading-green?style=for-the-badge)](#-hot--cold-context-architecture)
[![Startup Context](https://img.shields.io/badge/Startup%20Context-up%20to%2090%25%20smaller-brightgreen?style=for-the-badge)](#-measured-on-the-production-projects)
[![CI](https://github.com/Kal9941/agents-context-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/Kal9941/agents-context-framework/actions/workflows/ci.yml)

> **Operational Methodology and External Persistent Memory Architecture for AI-Assisted Software Engineering and Autonomous QA Agents** (Google Antigravity, Claude Code, Cursor, Copilot Workspace).

---

## ⚡ Executive Summary & Engineering ROI

Large Language Models (LLMs) acting as autonomous coding agents fail systematically in enterprise repositories due to **Context Window Bloat**, **Decision Hallucination**, and **Canonical Drift**. ACF delivers a structured, deterministic memory governance layer that resolves these bottlenecks:

| Metric / Capability | Unmanaged Agent Sessions | With Agents Context Framework (ACF) |
| :--- | :--- | :--- |
| **Startup Token Overhead** | Whole memory loaded: up to ~1.2 MB (~308k tokens) in the largest project | **Hot Zone only: ~6k - 28k tokens**; 44% to 90% smaller, growing with project size ([measured](#-measured-on-the-production-projects)) |
| **Session Cost & Latency** | Compounding token burn & high API lag | **Lean, targeted ingestion**: cold sections loaded only on demand |
| **Edge-Case Hallucination** | Agents recreate deleted tests / drop rules | **State drift checked** against an append-only audit history (`LOGS.md`) |
| **Diagnostic Discipline** | Infinite trial-and-error retry loops | **Circuit Breaker enforced** (`[R-DIAG]`: 2-attempt budget) |
| **Continuous Memory Linting** | Unchecked documentation formatting bloat | **Pre-commit memory linter** (`lint-agents.js`) |

---

## 📌 The Problem: Why Autonomous Agents Fail in Production

Enterprise codebases present 3 failure modes for autonomous AI agents:
1. **Context Window Exhaustion:** Injecting entire software architecture documents drains token quotas, degrades reasoning performance, and triggers high API billing.
2. **State & Decision Amnesia:** Agents forget previously resolved edge cases, revive intentionally deprecated patterns, or alter stable mock strategies.
3. **Loss of Traceability:** Subsequent agent sessions drift in coding standards, locator hierarchies, and diagnostic workflows.

ACF solves this by establishing an **external, persistent memory architecture** partitioned into four core pillars operating under the **Hot/Cold Context Loading** pattern.

---

## 🏗️ Hot × Cold Context Architecture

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

Sizes of `.agents/` (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`) as reported by `lint-agents.js` on 2026-12-10; tokens estimated at ~4 bytes per token.

| Project | Whole memory | Hot Zone loaded at startup | Saving |
| :--- | ---: | ---: | ---: |
| cypress-enterprise-suite | 1,232 KB (~308k tokens) | 115 KB (~28k tokens) | 90% |
| desktop-appium-delphi-suite | 286 KB (~71k tokens) | 43 KB (~10k tokens) | 84% |
| mobile-appium-cucumber-suite | 230 KB (~57k tokens) | 46 KB (~11k tokens) | 80% |
| playwright-e2e-portfolio | 53 KB (~13k tokens) | 26 KB (~6k tokens) | 50% |
| qa-cypress-portfolio | 50 KB (~12k tokens) | 28 KB (~7k tokens) | 44% |
| selenium-java-cucumber-suite | 49 KB (~12k tokens) | 27 KB (~6k tokens) | 44% |

The Hot Zone grows slowly, while the cold zone (lessons, inventory, history) keeps growing with the project, so the saving increases as the memory matures.

> **Legacy note:** projects created with the earlier pt-BR templates use `<!-- fim-quente -->`, `[QUENTE]` and "## Mapa de leitura". The linter and the skills accept both spellings, so existing projects keep working without migration.

---

## 🏛️ The 4 Pillars of Persistent Memory

| File | Purpose | Core Architectural Principle |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **How to work.** Operational rules, diagnostic budgets, locator hierarchies, and error taxonomy. | **Stable anchors (`[R-*]`)**: Rules use permanent identifier tags, preventing broken citations when sections expand. |
| **`PROJECT_CONTEXT.md`** | **What exists.** System architecture, environment contracts, and canonical test inventories (`L:`). | **Single source of truth**: Every test scenario is mapped 1:1 with its exact source code line number. |
| **`ROADMAP.md`** | **What to do.** Prioritized backlog (P0, P1, P2), active tasks, and session safety checkpoints. | **Deterministic checkpoints**: Each session registers its uncommitted changes (§4), preventing collisions across parallel agents; file locks are optional, per project. |
| **`LOGS.md`** | **What happened.** Dated audit log of validations, deliveries, and intentional deletions. | **Immutable record**: Consulted via Grep by issue/PR number; prevents re-implementing decommissioned code. |

---

## 🧩 Session Skills

Three generic skills drive the session lifecycle on top of `.agents/`. Anything project-specific (session registration, env flags, branch policy, lint command) is not hard-coded in the skills: each one first reads its own subsection in `AGENTS.md` §6 **"Project specifics for the skills"** (`[R-SKILL]`).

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

### How to use

1. **Install the skills** where your agent loads them (see [Installation](#%EF%B8%8F-installation--continuous-governance), step 2).
2. **Fill in `AGENTS.md` §6 `[R-SKILL]`** with your project's specifics: session start steps, state checks, closing steps, commit flags, branch policy and lint command.
3. **Run the cycle in each session:**
   ```text
   /init-project-context      # load the hot context and the active rules
   ... work on the task ...
   /update-context            # record lessons, inventory, backlog and history
   /pre-commit                # lint, isolation checks, commit message, branch + PR
   ```
4. **Multiple tabs/agents in parallel:** each session registers its uncommitted files in `ROADMAP.md` §4. A session that closes without committing leaves its row marked `ready to commit` or `DO NOT COMMIT yet: <reason>` with a suggested commit message, so another tab can safely commit later.

---

## 🔍 Curated Code Tour: Framework Primitives

Explore the core architectural primitives included in this repository:

* **[templates/AGENTS.md](templates/AGENTS.md):** Production-grade operational guidelines containing circuit breaker rules, anti-false positive protocols (`[R-AFP]`), and Arrange-Act-Assert enforcement.
* **[templates/lint-agents.js](templates/lint-agents.js):** Line-based governance script that verifies memory integrity on CI/pre-commit (enforcing Hot Zone size limits, delimiter existence, line lengths, unique section numbering, and filled-in placeholders).
* **[templates/PROJECT_CONTEXT.md](templates/PROJECT_CONTEXT.md):** Canonical system context schema with domain capability matrices and route contract indices.
* **[templates/ROADMAP.md](templates/ROADMAP.md):** Session coordination pattern designed for multi-agent and multi-threaded development workflows.
* **[templates/skills/](templates/skills/):** The three session skills (`init-project-context`, `update-context`, `pre-commit`).

---

## 🛠️ Installation & Continuous Governance

### 1. Copy the framework templates into your project:
```bash
cp -r templates/ .agents/
```
Then replace every `{{PLACEHOLDER}}` with your project's values (the linter fails while any remain). In `AGENTS.md`, keep the `<!-- QA -->` block (§3.3–§3.6), the `<!-- DEV -->` block (§3.7), or both.

### 2. Register the skills with your agent:
The session skills live in `.agents/skills/`, but each tool loads skills from its own folder. For Claude Code:
```bash
mkdir -p .claude/skills && cp -r .agents/skills/* .claude/skills/
```
For other agents, point their rules/commands mechanism to the same `SKILL.md` files. Keep `.agents/skills/` as the source of truth and re-copy after editing.

### 3. Configure Automated Governance Linting:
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

In this repository, `npm run docs:lint` checks the templates themselves in `--template` mode (placeholders allowed), and `npm test` runs the linter's test suite. Both run in CI on every push and pull request.

### 4. Track the template version:
`AGENTS.md` records the template version it came from (`ACF template: vX.Y.Z`). Before upgrading a project, read the entries above that version in [CHANGELOG.md](CHANGELOG.md); major versions list their breaking changes and upgrade path.

---

## 🌟 Production Implementations

The Agents Context Framework actively governs **over 1,600 automated tests across 6 projects** and diverse technology stacks (web, API, mobile and desktop):

| Project | Tests | Stack & scope |
| :--- | ---: | :--- |
| **[cypress-enterprise-suite](https://github.com/Kal9941/cypress-enterprise-suite)** | 1,190 | Web E2E and API contract tests for a React SPA + REST API (Cypress, k6, Zod, Strategy Pattern Mocks). |
| **[mobile-appium-cucumber-suite](https://github.com/Kal9941/mobile-appium-cucumber-suite)** | 198 | Android Compose scenarios against a real backend (Appium, UiAutomator2, WebdriverIO, Cucumber BDD). |
| **[playwright-e2e-portfolio](https://github.com/Kal9941/playwright-e2e-portfolio)** | 76 | Web E2E, API, BDD and framework self-tests; 132 executions across Chromium, Firefox and WebKit (Playwright, TypeScript, Zod contracts, failure classifier and trace). |
| **[selenium-java-cucumber-suite](https://github.com/Kal9941/selenium-java-cucumber-suite)** | 61 | Web E2E, API and unit tests; 117 executions across Chrome, Firefox and Edge (Selenium 4, Java 21, Cucumber, REST Assured, JSON Schema, WebDriver BiDi). |
| **[qa-cypress-portfolio](https://github.com/Kal9941/qa-cypress-portfolio)** | 56 | Web E2E and REST API in BDD, plus a legacy `it()` mirror (Cypress, Cucumber, POM, Faker.js, k6, GitHub Actions). |
| **[desktop-appium-delphi-suite](https://github.com/Kal9941/desktop-appium-delphi-suite)** | 24 | Legacy Win32/Delphi VCL desktop automation, including formula calculation checks (Appium, Windows Driver, WebdriverIO, Cucumber BDD). |
| **Total** | **1,605** | |

Counts are the canonical static counts recorded in each project's `.agents/PROJECT_CONTEXT.md` §1 (or `ROADMAP.md` §1); browser/device executions are higher.

---

## 📄 License & Authorship
Distributed under the MIT License. Created by **Klismam Monteiro** ([@Kal9941](https://github.com/Kal9941)).
