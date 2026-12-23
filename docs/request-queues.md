# Request queues between repositories (optional)

[← README](../README.md)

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
2. Each repository's `request-monitor` polls the queues every few seconds with [`watch-queues.sh`](../templates/skills/request-monitor/watch-queues.sh). It reports new `open` requests to the receiver and new results (`done`, `refused`, `passed`, `failed`, or `blocked`, which is still pending) to the requester. The script reads only the `ID`/`Status` lines, so the watch costs no tokens until something changes.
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
- **Token-cheap:** the watcher is a shell loop, not an agent. Open requests are read by `Grep`, and closed ones leave the hot path for `LOGS.md`.
- **Safe in automatic mode:** the skill never commits, never edits another repository's statuses (only its own `Ack`), never prints secrets and always reports what it could not validate.

The three Save the Stickman repositories ([app](https://github.com/Kal9941/app-save-the-stickman), [database](https://github.com/Kal9941/db-save-the-stickman), [test suite](https://github.com/Kal9941/appium-save-the-stickman)) are the reference implementation.
