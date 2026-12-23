# How the memory is loaded

[← README](../README.md)

## The 4 files

| File | Purpose | Core Architectural Principle |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **How to work.** Operational rules, diagnostic budgets, locator hierarchies, and error taxonomy. | **Stable anchors (`[R-*]`)**: Rules use permanent identifier tags, preventing broken citations when sections expand. |
| **`PROJECT_CONTEXT.md`** | **What exists.** System architecture, environment contracts, and canonical test inventories (`L:`). | **Single source of truth**: each test in the inventory has the file and line where it is. |
| **`ROADMAP.md`** | **What to do.** Prioritized backlog (P0, P1, P2), active tasks, and session safety checkpoints. | **One row per session**: each session registers its uncommitted changes (§4), so parallel agents see each other's work; file locks are optional, per project. |
| **`LOGS.md`** | **What happened.** Dated audit log of validations, deliveries, and intentional deletions. | **Permanent record**: Consulted via Grep by issue/PR number; prevents re-implementing decommissioned code. |

## Hot × cold loading

Every file of `.agents/` except `LOGS.md` is partitioned using the explicit delimiter `<!-- end-hot -->`:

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

* **Hot Zone (Above `<!-- end-hot -->`):** Read at the start of a session by the `init-project-context` skill, or by an agent that follows the root `AGENTS.md`. Contains only the rules of every turn, stable anchor rules (`[R-*]`), active backlog items, and master lookup tables. A cold section whose heading ends with `[HOT]` (e.g. the inventory index) is also read at startup.
* **Cold Zone (Below the marker):** In-depth documentation, line-by-line test inventories (`L:`), and historical changelogs. The agent only reads specific cold subsections on-demand using targeted searches (`Grep`) guided by the **Reading Map**.

## How a cold section is opened

At the top of `AGENTS.md` and `PROJECT_CONTEXT.md`, in the hot zone, the **Reading Map** lists the cold sections. Its "Read when" column is the trigger: **no trigger, no read**. Three rows of the [`AGENTS.md` template](../templates/AGENTS.md):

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

## Measured on the production projects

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

The largest memories save the most: the cold zone (lessons, inventory, history) grows with the project, while the linter keeps the hot zone under a ceiling, which each project can adjust.

Until v2.8.0 the linter, and the numbers published here, missed `[HOT]` sections whose tag is in backticks, so earlier figures (up to 91%) were overstated.

> **Legacy note:** projects created with the earlier pt-BR templates use `<!-- fim-quente -->`, `[QUENTE]` and "## Mapa de leitura". The linter and the skills accept both spellings, so existing projects keep working without migration.
