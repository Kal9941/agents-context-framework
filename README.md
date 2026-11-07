# 🤖 Agents Context Framework (ACF)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![AI Engineering](https://img.shields.io/badge/AI%20Engineering-Agent%20Memory%20%26%20Governance-blueviolet?style=for-the-badge)](#)
[![Hot/Cold Context](https://img.shields.io/badge/Architecture-Hot%2FCold%20Context%20Loading-green?style=for-the-badge)](#-hot--cold-context-architecture)
[![Zero Token Waste](https://img.shields.io/badge/Optimization-80%25%20Token%20Reduction-brightgreen?style=for-the-badge)](#)

> **Operational Methodology and External Persistent Memory Architecture for AI-Assisted Software Engineering and QA** (Google Antigravity, Claude Code, Cursor, Copilot Workspace).

> 🌐 **Language Note:** While this framework specification is presented in English for international adoption, the included sample template files in `templates/` and referenced test suites are authored in **Brazilian Portuguese (pt-BR)**, representing real-world enterprise production usage.

---

## 📌 Why Agents Context Framework?

Large Language Models (LLMs) acting as autonomous coding agents encounter three critical failure modes in real enterprise codebases:
1. **Context Window Bloat:** Feeding entire architecture documents into the context window drains token quotas, increases latency, and dilutes model attention.
2. **State & Decision Hallucination:** Agents forget previously resolved edge cases or inadvertently recreate tests and features that were intentionally decommissioned.
3. **Loss of Canonical Traceability:** Concurrent or subsequent agent sessions drift in coding standards, locator hierarchies, and failure diagnosis heuristics.

The **Agents Context Framework (ACF)** solves this by establishing an **external, persistent memory structure** partitioned into four core pillars under the **Hot/Cold Context Loading** pattern, cutting token overhead by over 80% while ensuring deterministic agent adherence.

---

## 🏗️ Hot × Cold Context Architecture

Every master document within the `.agents/` directory is strictly partitioned:

```mermaid
graph TD
    subgraph "Session Startup (Hot Context: ~15k-25k tokens)"
        H1[AGENTS.md<br/>Operational Checklist & Stable R-* Rules]
        H2[PROJECT_CONTEXT.md<br/>Stack, Contracts & Canonical Indexes]
        H3[ROADMAP.md<br/>Active Backlog & Execution Checkpoints]
    end

    subgraph "On-Demand Lookups (Cold Context: Targeted Grep)"
        F1[AGENTS.md Cold<br/>Mock Lessons, Selector Heuristics]
        F2[PROJECT_CONTEXT.md Cold<br/>Line-by-Line Inventory L: & Business Rules]
        F3[HISTORICO.md<br/>Delivery Audit Log & Validation History]
    end

    H1 -->|Grep via Reading Map| F1
    H2 -->|Grep via Canonical Index| F2
    H3 -->|Grep via Issue/PR Number| F3
```

* **Hot Zone (Above `<!-- fim-quente -->`):** Loaded automatically at agent session boot. Contains only immutable operational checklists, stable anchor rules (`[R-*]`), active backlog items, and master indexes.
* **Cold Zone (Below the marker):** Detailed documentation, line-by-line test inventories (`L:`), and historical changelogs. The agent only reads specific cold subsections on-demand using targeted searches (`Grep`) guided by the **Reading Map**.

---

## 🏛️ The 4 Pillars of Persistent Memory

| File | Purpose | Core Principle |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **How to work.** Operational rules, diagnostic budgets, locator hierarchies, and error taxonomy. | Stable anchors (`[R-*]`). Never reference shifting section numbers. |
| **`PROJECT_CONTEXT.md`** | **What exists.** System architecture, environment contracts, and canonical test inventories (`L:`). | Single source of truth for the system under test. |
| **`ROADMAP.md`** | **What to do.** Prioritized backlog (P0, P1, P2), active tasks, and session safety checkpoints. | Tabular backlog format for instant triage without token waste. |
| **`HISTORICO.md`** | **What happened.** Dated audit log of validations, deliveries, and intentional deletions. | Searched strictly via Grep by issue/PR/feature identifier. |

---

## 🛠️ Installing in Any Repository

### 1. Copy the template folder into your repository root:
```bash
cp -r templates/ .agents/
```

### 2. Continuous Governance Linting:
ACF includes an automated governance script (`scripts/lint-agents.js`) that enforces memory integrity on pre-commit:
* Fails if the `<!-- fim-quente -->` delimiter is missing or duplicated.
* Fails if the Hot Zone exceeds token/line ceilings.
* Fails if single lines exceed streaming length limits.

Add to your `package.json`:
```json
{
  "scripts": {
    "docs:lint": "node .agents/lint-agents.js"
  }
}
```

---

## 🌟 Real-World Reference Implementations

The Agents Context Framework powers the following production test suites:
* [cypress-enterprise-suite](https://github.com/Kal9941/cypress-enterprise-suite) — Governance of 1,190+ Web E2E and API contract tests.
* [mobile-appium-cucumber-suite](https://github.com/Kal9941/mobile-appium-cucumber-suite) — Governance of 198 Android Compose scenarios.
* [desktop-appium-delphi-suite](https://github.com/Kal9941/desktop-appium-delphi-suite) — Legacy Win32/Delphi VCL desktop automation.

---

## 📄 License
Distributed under the MIT License. Created by [Klismam Monteiro](https://github.com/Kal9941).
