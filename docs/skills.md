# Session skills

[← README](../README.md)

Three generic skills drive the session lifecycle (a fourth, optional one watches cross-repository queues) on top of `.agents/`. Anything project-specific (session registration, env flags, branch policy, lint command) is not hard-coded in the skills: each one first reads its own subsection in `AGENTS.md` §6 **"Project specifics for the skills"** (`[R-SKILL]`).

```mermaid
graph LR
    A["/init-project-context<br/>open session"] --> B["work<br/>(rules from the hot zone)"]
    B --> C["/update-context<br/>sync .agents/"]
    C --> D["/pre-commit<br/>commit + PR"]
```

| Skill | When to run | What it does |
| :--- | :--- | :--- |
| **`/init-project-context`** | At the start of every session, before the first task. | Reads only the hot zone of `AGENTS.md`, `ROADMAP.md` and `PROJECT_CONTEXT.md` (plus `[HOT]` sections), runs the `[R-SKILL]` startup steps, asks once for what only the operator decides (merge policy, and the stack of a project with no code), makes subagents use the session's model, measures the real state (`.only`/`.skip` in specs, `git status`, locks) and prints a compact report: files and line ranges read, test counts, divergences between docs and code, and P0/P1 backlog titles. Never reads cold sections or `LOGS.md`. |
| **`/update-context`** | At the end of a session (or before closing the tab), after the work is done. | Cleans leftovers (dumps, temp files, throwaway specs), files each outcome in the right place (lesson → topic's cold section; system fact → `PROJECT_CONTEXT.md`; test change → counts + inventory; backlog → table + body; delivery → `LOGS.md`), writes the session's row in `ROADMAP.md` §4 with state and suggested commit, clears its locks and runs the docs lint. |
| **`/pre-commit`** | When you are ready to commit, usually right after `/update-context`. | Checks multi-session coordination (§4 rows, locks, `DO NOT COMMIT yet` states), environment flags and fixture diffs, runs the docs lint (blocking), blocks on any `.only`, drafts a Conventional Commits message from the §4 suggestions checked against `git diff`, then creates a new branch, pushes and opens the PR. The merge follows the project's merge policy. |
| **`/request-monitor`** *(optional)* | When the project exchanges requests with sibling repositories (app ↔ backend ↔ test suite). | Polls the request queues with `watch-queues.sh`, handles incoming requests that need no operator decision, acts on the answers to its own requests and writes the `Ack`, renews the watch until the operator stops it. See [Multi-repository request queues](request-queues.md). |

### How to use

1. **Install the skills** where your agent loads them (see [Setup guide, step 2](setup.md#2-register-the-skills-with-your-agent)).
2. **Fill in `AGENTS.md` §6 `[R-SKILL]`** with your project's specifics: session start steps, state checks, closing steps, commit flags, branch policy and lint command.
3. **Run the cycle in each session:**
   ```text
   /init-project-context      # load the hot context and the active rules
   ... work on the task ...
   /update-context            # record lessons, inventory, backlog and history
   /pre-commit                # lint, isolation checks, commit message, branch + PR
   ```
4. **Multiple tabs/agents in parallel:** each session registers its uncommitted files in `ROADMAP.md` §4. A session that closes without committing leaves its row marked `ready to commit` or `DO NOT COMMIT yet: <reason>` with a suggested commit message, so another tab can safely commit later.
