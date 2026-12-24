# PROJECT_CONTEXT.md — Master Architecture and Domain Context · {{PROJECT}}

> **Updated:** {{DATE}} · Working rules: `AGENTS.md` · Status and backlog: `ROADMAP.md` · History: `LOGS.md`.
> **How to read:** hot up to `<!-- end-hot -->` (§1–§5) plus §10.0 `[HOT]`; the rest is cold, opened on demand through the **Map** below. Numbering preserved.

## Reading map (on demand)
> **Hot** = §1–§5 + §10.0 (index, `[HOT]`). **Cold** = §6–§9 and §10.1+; open with `Grep` (route, identifier, name, tag).

| Section (cold) | What it answers | Read when |
|---|---|---|
| §6 Business rules | domain rules, states, transitions | the task touches that rule; before stating the expected behavior |
| §7 Permissions and access | who can do what, by scope | a task/test ties a permission to a behavior |
| §8 Contracts per route / interface | measured status, fields, errors | **always** before writing against a route/interface: `Grep` the route |
| §9 {{TOPIC_9}} | {{TOPIC_9_DESC}} | the task touches {{TOPIC_9}} |
| §10.1+ Inventory | each {{INVENTORY_UNIT}} with its location and what it does | duplicates before creating; impact of an issue/PR; locating by symptom |

---

## 1. Overview and Canonical Count
{{PROJECT_DESCRIPTION}}

| {{INVENTORY_COLUMN}} | Qty | Scope | Notes |
|---|---|---|---|
| (fill in from the repository) | | | |
| **Total** | **0** | | <!-- R-COUNT --> |

> Tests only, every type included. One row per type; with one row per file, add a `Subtotal <type>` row for each type. The Total row is the source of the count (`AGENTS.md` `[R-COUNT]`).

Current state of exceptions (disabled, pending validation): see `ROADMAP.md` §1. History: `LOGS.md` §1.

---

## 2. Technology Stack
- {{STACK}}

> `[R-STACK]`: read it from the code. No code yet → ask the operator for the language, the main framework and the test tool; never choose for them.

---

## 3. Directory Structure
```text
{{DIRECTORY_TREE}}
```

---

## 4. Environment Variables and Configuration
- {{ENV_VARS}}

---

## 5. Architecture
- {{ARCHITECTURE}}

---

<!-- end-hot -->

# On-demand sections (cold) — open through the Map; §10.0 is the only hot block below this point

## 6. Business and Domain Rules
### {{DOMAIN_1}}
- (no rules recorded yet — only what was measured/confirmed)

## 7. Permissions and Access
- (no records yet)

## 8. Contracts per Route / Interface `[ROUTE]`
| `[ROUTE]` | Contract | Source (PR/issue) |
|---|---|---|
| (no records yet) | | |

## 9. {{TOPIC_9}}
- (no records yet)

## 10. Canonical Inventory of {{INVENTORY_UNIT_PLURAL}}
> **How to use:** Grep by route, PR, name or tag — the §10.0 index says where it is; each §10.x row has the location (`L:` checked by Grep), the name and what it does/validates. Sync: `AGENTS.md` `[R-SYNC]`.

### 10.0 Index `[HOT]`
| File · group | Identifiers | Qty | Area | Routes · PR |
|---|---|---|---|---|
| (fill in) | | | | |

### 10.1 {{FILE_1}}
| # | Location | Name | What it does/validates |
|---|---|---|---|
| (fill in) | | | |
