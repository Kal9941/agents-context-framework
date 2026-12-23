# ROADMAP.md — Status, Prioritized Backlog and Coordination · {{PROJECT}}

> **Updated:** {{DATE}} · **How to read:** hot up to `<!-- end-hot -->` — §1 numbers, §2 backlog table (title + 1 line), §3 pointer, §4 multi-session. Cold: §5 body of each item (open with `Grep "#### P1-01"`), §6 request queues (optional; `Grep` the open statuses). Validation and delivery history: `LOGS.md`.

## 1. Status
- **0 {{INVENTORY_UNIT_PLURAL}}** — (count per file/group, numbers only; same source as `PROJECT_CONTEXT.md` §1) <!-- R-COUNT -->
- Active exceptions (disabled, pending validation, intentionally red): none.

---

## 2. Active Prioritized Backlog
> One row per item: priority in the ID (`P0` infra/stability · `P1` pending rule/feature · `P2` continuous improvement), title, 1-line summary and where the body lives (§5, cold). A delivered item leaves this table and becomes ≤ 3 lines in `LOGS.md` §2. Never write investigation notes in this table — they go in §5.

| ID | Item | Summary | Detail |
|---|---|---|---|
| (no items) | | | |

---

## 3. Delivery Log
> Lives in `LOGS.md` §2 (write-only; look up by Grep of issue/PR). New delivery: ≤ 3 lines there, never here.

---

## 4. Uncommitted Changes per Session (multi-session coordination, `AGENTS.md` `[R-MULTI]`)
> When a file is done in the turn, register it here (BEFORE releasing the lock, if the project uses locks — `AGENTS.md` `[R-SKILL]`). Before preparing a commit, read this table and the active locks, if any. Delete a row in the same commit that carries its files; the docs lint fails on a row with nothing left to commit (`[R-FRESH]`).

| Session | When (ISO) | Files | Summary |
|---|---|---|---|
| | | | |

---

<!-- end-hot -->

## 5. Backlog Item Details (cold — full body of each ID in table §2)
> Open with `Grep "#### <ID>"`. When updating an item: the body changes here; the §2 table row only if the title/summary changes.

### 🔴 P0 — Infrastructure and stability

### 🟡 P1 — Pending rules and features

### 🟢 P2 — Continuous improvements

## 6. Request queues (optional — only when the project exchanges requests with other repositories, `AGENTS.md` `[R-QUEUE]`)
> One `### <prefix>-NNN` queue per direction (e.g. `F-NNN` from the app, `S-NNN` from the suite). Only **open** requests live here (`open`, `in triage`, `in progress`, `blocked`): read them with `Grep "Status:\*\* (open|in triage|in progress|blocked)"`, never the whole section. A closed request stays until the requester adds `- **Ack:** YYYY-MM-DD` to it (its watcher must see the closing status); then the owner of this file moves it to `LOGS.md` §1 as 1 line.
> The watcher reports an acknowledged block as `acked`, and the docs lint fails while it stays here. §1 of this file lists only open or unacknowledged requests, with the status each block has (for a queue in another repository, only the outcome must match: closed or blocked).
> Entry: `- **ID:** \`X-NNN\`` · `- **Date / origin:**` · `- **Request:**` (sub-items for long text, lines ≤ 600 characters) · `- **Status:**` · `- **Ack:**` (by the requester).
