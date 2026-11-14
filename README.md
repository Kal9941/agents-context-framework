# 🤖 Agents Context Framework (ACF)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![AI Engineering](https://img.shields.io/badge/AI%20Engineering-Agent%20Memory%20%26%20Governance-blueviolet?style=for-the-badge)](#)
[![Hot/Cold Context](https://img.shields.io/badge/Architecture-Hot%2FCold%20Context%20Loading-green?style=for-the-badge)](#-hot--cold-context-architecture)
[![Zero Token Waste](https://img.shields.io/badge/Optimization-80%25%20Token%20Reduction-brightgreen?style=for-the-badge)](#)

> **Operational Methodology and External Persistent Memory Architecture for AI-Assisted Software Engineering and Autonomous QA Agents** (Google Antigravity, Claude Code, Cursor, Copilot Workspace).

> 🌐 **Language Note:** While this specification and architecture guide is presented in English for international engineering teams and recruiters, the reference template implementations in `templates/` and production suites are authored in **Brazilian Portuguese (pt-BR)**, representing real-world enterprise operations.

---

## ⚡ Executive Summary & Engineering ROI

Large Language Models (LLMs) acting as autonomous coding agents fail systematically in enterprise repositories due to **Context Window Bloat**, **Decision Hallucination**, and **Canonical Drift**. ACF delivers a structured, deterministic memory governance layer that resolves these bottlenecks:

| Metric / Capability | Unmanaged Agent Sessions | With Agents Context Framework (ACF) |
| :--- | :--- | :--- |
| **Startup Token Overhead** | 100k - 200k tokens per prompt cycle | **15k - 25k tokens** (80%+ reduction via Hot Zone) |
| **Session Cost & Latency** | Compounding token burn & high API lag | **Sub-second agent ingestion**, minimal token footprint |
| **Edge-Case Hallucination** | Agents recreate deleted tests / drop rules | **0% state drift** via immutable audit history (`HISTORICO.md`) |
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

Every master document within the `.agents/` directory is partitioned using the explicit delimiter `<!-- fim-quente -->`:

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

* **Hot Zone (Above `<!-- fim-quente -->`):** Ingested automatically at session boot. Contains only immutable operational checklists, stable anchor rules (`[R-*]`), active backlog items, and master lookup tables.
* **Cold Zone (Below the marker):** In-depth documentation, line-by-line test inventories (`L:`), and historical changelogs. The agent only reads specific cold subsections on-demand using targeted searches (`Grep`) guided by the **Reading Map**.

---

## 🏛️ The 4 Pillars of Persistent Memory

| File | Purpose | Core Architectural Principle |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **How to work.** Operational rules, diagnostic budgets, locator hierarchies, and error taxonomy. | **Stable anchors (`[R-*]`)**: Rules use permanent identifier tags, preventing broken citations when sections expand. |
| **`PROJECT_CONTEXT.md`** | **What exists.** System architecture, environment contracts, and canonical test inventories (`L:`). | **Single source of truth**: Every test scenario is mapped 1:1 with its exact source code line number. |
| **`ROADMAP.md`** | **What to do.** Prioritized backlog (P0, P1, P2), active tasks, and session safety checkpoints. | **Deterministic checkpoints**: Tasks track active session locks, preventing collisions across parallel agents. |
| **`HISTORICO.md`** | **What happened.** Dated audit log of validations, deliveries, and intentional deletions. | **Immutable record**: Consulted via Grep by issue/PR number; prevents re-implementing decommissioned code. |

---

## 🔍 Curated Code Tour: Framework Primitives

Explore the core architectural primitives included in this repository:

* **[templates/AGENTS.md](templates/AGENTS.md):** Production-grade operational guidelines containing circuit breaker rules, anti-false positive protocols (`[R-AFP]`), and Arrange-Act-Assert enforcement.
* **[templates/lint-agents.js](templates/lint-agents.js):** Custom AST and line-by-line governance script that verifies memory integrity on CI/pre-commit (enforcing Hot Zone token limits, delimiter existence, and streaming line lengths).
* **[templates/PROJECT_CONTEXT.md](templates/PROJECT_CONTEXT.md):** Canonical system context schema with domain capability matrices and route contract indices.
* **[templates/ROADMAP.md](templates/ROADMAP.md):** Session coordination pattern designed for multi-agent and multi-threaded development workflows.

---

## 🛠️ Installation & Continuous Governance

### 1. Copy the framework templates into your project:
```bash
cp -r templates/ .agents/
```

### 2. Configure Automated Governance Linting:
Add the governance script to your `package.json` to enforce memory rules on pre-commit or CI:
```json
{
  "scripts": {
    "docs:lint": "node .agents/lint-agents.js"
  }
}
```

The linter validates:
- Presence and uniqueness of `<!-- fim-quente -->` markers.
- Hot Zone line/token count ceilings (preventing context bloating).
- Maximum single-line character length (preventing streaming truncation).

---

## 🌟 Production Implementations

The Agents Context Framework actively governs **over 1,400+ automated tests** across diverse technology stacks:

* **[cypress-enterprise-suite](https://github.com/Kal9941/cypress-enterprise-suite)** — 1,190+ Web E2E and API contract tests (Cypress, k6, Zod, Strategy Pattern Mocks).
* **[mobile-appium-cucumber-suite](https://github.com/Kal9941/mobile-appium-cucumber-suite)** — 198 Android Compose scenarios (Appium, UiAutomator2, Cucumber BDD).
* **[desktop-appium-delphi-suite](https://github.com/Kal9941/desktop-appium-delphi-suite)** — Legacy Win32/Delphi VCL desktop automation (Appium, Windows Driver, Win32 P/Invoke).

---

## 📄 License & Authorship
Distributed under the MIT License. Created by **Klismam Monteiro** ([@Kal9941](https://github.com/Kal9941)).
