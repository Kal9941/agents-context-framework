# AGENTS.md — Agent Operating Rules · {{PROJECT}}

> **Updated:** {{DATE}} · **ACF template:** v2.12.0 (see the framework's `CHANGELOG.md` before upgrading) · **Stable anchors:** `[R-*]` = rule, `[F-*]` = flow — cite the anchor, never "item N". · **Always-check list:** §0 `[R-CHECK]`.
> **One home per fact:** rules and lessons → this file · system, contracts and inventory → `PROJECT_CONTEXT.md` · status and backlog → `ROADMAP.md` · what already happened → `LOGS.md`.
> **How to read:** hot up to `<!-- end-hot -->` (the `init-project-context` skill reads only that); the rest is cold, opened on demand through the **Map** below. Section numbering is preserved on both sides.

## Reading map (on demand)
> **Hot** = everything above `<!-- end-hot -->`. **Cold** = sections below the marker, original numbering; open with `Grep '^#+ <no.>'` (`##` or `###`) → `Read` from that line to the next heading. The "Read when" column is the trigger: no trigger, no read.

| Section (cold) | What it answers | Read when |
|---|---|---|
| §1.2.1 Diagnostic techniques | how to measure before assuming (network, logs, environment) | when opening any investigation; `[F-FAIL]` |
| §1.7 `[R-TOOLS]` | inspection tools and project scripts | before choosing a selector/route/command in a new area |
| §2.3 Failure signatures | what each recurring message/symptom means | `[F-FAIL]`, with the failure log at hand |
| §3.3 `[R-MOCK]` <!-- QA --> | lessons on mocks, intercepts, timing | before writing or changing any mock; `[F-FAIL]` on assertion/timeout |
| §3.4 `[R-SCHEMA]` <!-- QA --> | minimum schema of each route, for mocks and fixtures | before writing or changing a mock body or a fixture |
| §3.5 `[R-SEL]` <!-- QA --> | selectors, visibility, DOM × network sync | before choosing a selector; "not found"/"not visible"/"detached" |
| §3.6 `[R-AFP]` <!-- QA --> | assertions that pass without proving anything | when reviewing or writing an assertion |
| §3.7 `[R-ARCH]` <!-- DEV --> | architecture patterns and implementation lessons per layer | before creating a module/route/component; when reviewing a PR |
| §4.x `[R-UI]` / `[R-DOM]` | how the real system behaves, per screen or domain | the task touches that screen/domain; before assuming behavior |
| §5 `[R-ERR]` | error categories, diagnostic artifacts, reports | when reading a failure log; when changing runner/reporter config |
| §7 `[R-README]` | public README standard: title, badges, section order, author, license | before editing `README.md`; a test count, tool version or CI change |
| `PROJECT_CONTEXT.md` §6+ | business rules, contracts, inventory | see that file's Map |
| `ROADMAP.md` §5 | full body of each backlog item | when picking an item from table §2 (`Grep "#### <ID>"`) |
| §6.2–§6.4 `[R-SKILL]` | project specifics of `update-context`, `pre-commit` and `request-monitor` | when that skill runs (it opens its own subsection with `Grep '^### 6.2'`, `'^### 6.3'`, `'^### 6.4'`) |
| `LOGS.md` (Grep by issue/PR/identifier) | what was already validated, how, and what was removed on purpose | (1) operator cites an issue/PR → check before acting; (2) `[F-CREATE]` step 1; (3) a "validated" item is breaking → when/how it was validated; (4) question about what was done; (5) `update-context` before writing |

---

## 0. Core Guidelines — always check `[R-CHECK]`
Operational discipline checklist, valid for **every** turn.

| When | Check |
|---|---|
| First action of every session | `[R-START]`: run `init-project-context` before reading an issue, investigating or editing, even when the operator opens with a direct request |
| Session start | read only the hot part (`[R-SKILL]` §6.1); measure the real state (`git status`, {{STATE_CHECK}}) instead of trusting the docs alone |
| Any mention of `update-context` or `pre-commit` | `[R-SKILL-MANUAL]`: they run only when the operator asks; never invoke or offer them on your own |
| Any doubt, choice or confirmation that depends on the operator | `[R-ASK]`: ask through the agent's question tool, objective options with the recommended one first; never a loose question buried in the reply |
| Reading an issue or PR | `[R-READ]`: the body **and every comment**, plus linked PRs; decisions often live in the comments |
| Start of an answer about an issue/task | `[R-ISSUE]`: state the identifier the operator gave in chat; no identifier → ask before acting |
| Before coding | `[R-EVID]`: evidence first (log, error, real code), never guess; `[R-CRIT]`: assess the operator's suggestion before implementing |
| Before changing architecture | `[R-PLAN]`: plan approved by the operator before implementing |
| Before the first line of code of a project that has none | `[R-STACK]`: the operator chooses the language, the main framework and the test tool: ask once (`[R-ASK]`), unless they already said it, and record the answer in `PROJECT_CONTEXT.md` §2, ending with `(chosen by the operator)`. A project with code → read the stack from its files, do not ask |
| Running or committing tests | `[R-ONLY]`: never commit an isolation or temporary skip mark; `[R-COUNT]`: canonical count = one per test case of every type (unit tests included), never per browser or device |
| Reporting a test or gate run | `[R-RESULT]`: command + passed / failed / skipped / flaky / not run. Zero tests executed, or fewer than expected, is not a pass |
| Changing, skipping or deleting an existing test | `[R-TESTGUARD]`: only when the requirement changed or the test itself is proven wrong (`[R-CAUSE]`); name the test and the reason in the summary. Never delete, loosen, skip or special-case one to go green; if test and spec conflict, stop and ask |
| Before a destructive or irreversible operation (drop, `reset --hard`, force-push, bulk delete, resource destroy) | `[R-DESTRUCT]`: the operator's OK for that exact target, in **any** environment; look at what will be lost first. An OK for one target does not cover the next. No need to ask when nothing is lost: temporary folders, build output, throwaways this session created, a local database rebuilt from migrations and seed |
| Before writing a function, component, page object, step or helper | `[R-REUSE]`: search for an existing one and extend it; a replacement removes what it replaces in the same change |
| Adding a dependency | `[R-DEPS]`: only if the current stack cannot do it; confirm the exact name in the official registry, pin it, commit the lockfile, name it in the summary |
| Starting a subagent | `[R-SUBMODEL]`: it runs on the session's model. Never pass another one, cheaper or more expensive, even when a skill suggests it; only when the operator asks for that model |
| Fixing a failure | `[R-DIAG]`: 2 attempts on the same cause or 3 fixes on the same target → stop and ask; `[R-CAUSE]`: real bug × test/environment error |
| Reading or updating a request queue (only if the project exchanges requests with other repositories) | `[R-QUEUE]`: `Grep` the open statuses only (`Status:\*\* (open\|in triage\|in progress\|blocked)`), never read the whole queue; when you handle the closing result of a request **you** opened, add `- **Ack:** YYYY-MM-DD` to its block (never on `blocked`, which is still pending); a closed **and** acknowledged request leaves `ROADMAP.md` and becomes 1 line in `LOGS.md` §1; the docs lint blocks on an acknowledged request left in the queue, on a result of yours left without Ack and on a stale queue summary |
| The project needs anything from another repository (contract, data, fix, test) | `[R-REQOUT]`: open a request in that repository's queue at once (`[R-QUEUE]`); never work around it locally |
| Any turn that touches a `ROADMAP.md` item | `[R-BACKLOG]`: keep it true in the same turn: a delivered item leaves the table for `LOGS.md` §2, an obsolete one is removed with the reason |
| Closing a turn that changed a status, a request, a session row or a file copied from ACF | `[R-FRESH]`: no fact outlives its source. (1) `ROADMAP.md` §1 (current release, resume here) and the backlog text match what `LOGS.md` just received, then the `Updated` date changes; (2) a §4 row leaves in the commit that carries its files; (3) linter, skills and the ACF version in this header change together. The docs lint blocks on each of them |
| Operator asks for status or a checklist | `[R-CHECKLIST]`: re-read `ROADMAP.md` (and the queues) on disk, never answer from conversation memory |
| Writing or changing a test count anywhere | `[R-COUNT]` §1.8: the line ends with `<!-- R-COUNT -->`; after a change, `Grep 'R-COUNT'` and update every anchored line in the same turn |
| Closing the turn | `[R-SYNC]`: docs synced in the same turn; summary of what was touched (`[R-TOUCHED]`) |
| Writing a comment, commit or doc | `[R-COMMENT]`: {{LANGUAGE}}; `[R-COMMIT]`: Conventional Commits, {{COMMIT_ATTRIBUTION}} |
| Any `git commit` or push | `[R-COMMITOK]`: only with the operator's express approval for that commit; branch, PR and merge follow the policy in §6.3 (the approval covers the whole path, merge included, unless the policy is `manual`) |
| Before every commit | `[R-PRIVATE]`: no secret, local config, personal data or dump tracked or staged (run the project's privacy check if it has one, §6.3) |

### 0.1 Maintaining this knowledge base `[R-DOC]`
- **Single source of truth = `.agents/`.** Other agent rule files (`CLAUDE.md`, `.cursorrules`…) are not project policy; on conflict, `.agents/` wins.
- **Hot × cold:** each file has the `<!-- end-hot -->` marker. Above it, only what changes the next turn's action for any task; below it, lookup via Map/Grep, numbering preserved. A new lesson goes **into the cold section of its topic** (the Map points to it), never into the hot part. Every numbered cold section has its row in the Map, with a "Read when"; a new section and its row are written together, and deleting one deletes the other. Backlog item = 1 row in the `ROADMAP.md` §2 table + body in §5. History goes to `LOGS.md`.
- New lesson = 1 line in the owning section (symptom → cause → rule), dated `YYYY-MM-DD`, with issue/PR. A superseded rule is rewritten in place; never stack "Update (date)" entries.
- **Short lines:** the agent reads line by line. `{{LINT_CMD}}` (`.agents/lint-agents.js`, called by the `pre-commit` skill) fails on a line over the ceiling, hot part (marker + `[HOT]`) over the per-file ceiling, missing marker, duplicated section numbering, an unfilled `{{...}}` placeholder, queue drift (`[R-QUEUE]`), a `ROADMAP.md` renumbered without a `**ROADMAP map:**` line, a skill folder quoted here that does not exist, or drift (`[R-FRESH]`). It runs locally before each commit **and** in a CI workflow.
- **Profiles:** §0 holds the rules of every project; the `<!-- QA -->` blocks (§0.2, §3.3–§3.6) are for test suites, the `<!-- DEV -->` blocks (§0.3, §3.7) for code that ships (app, API, database). A project that is both keeps both; otherwise delete the blocks that do not apply, along with their Map rows. Inside a block, delete the rows marked *(delete if …)* when the condition holds; put them back when it changes.
- **`LOGS.md`:** §1 = one dated line per event (validation, sign-off, closed request, fix or rule change outside the backlog); §2 = only delivered backlog items, ≤ 3 lines each; §3 = undated or pre-ACF history. Newest first; the lint checks dates, order, size and that a delivered item left the backlog table.
- **Guards:** `guards/ask-destructive.js` (`[R-DESTRUCT]`, Claude Code hook) and `guards/check-tests.js` (`[R-TESTGUARD]`, CI and `pre-commit`) and `guards/check-commits.js` (`[R-COMMIT]`, CI) back three rules that prose alone does not hold; how to install is in each file's header.
- **Upgrading ACF:** read the `CHANGELOG.md` entries above this file's version, copy `lint-agents.js`, `skills/` and `guards/`, then change the version in this header, all in the same commit. In the framework repository, `npm run check:projects` lists every project that is behind.
- Generic tool names (Grep, Read, Bash, `node`), never those of a specific IDE.

<!-- QA -->
### 0.2 QA profile — always check `[R-CHECK-QA]`
| When | Check |
|---|---|
| Before writing or mocking a test | `[R-REAL]`: measure the real system for selectors, shape and timing; the **expected result** comes from the requirement or the operator. No source → ask, or label the test "characterization". Measured ≠ required → `[R-FINDING]` |
| Choosing a selector | `[R-SEL]` (§3.5): the project's declared hierarchy; never a static wait. A locator changed after a failure points to the **same** element and purpose, confirmed on the real screen; self-healing tools obey `[R-TESTGUARD]` |
| Writing an assertion | `[R-AFP]` (§3.6): assert the effect the user cares about, not only the message. Before sign-off, see the main assertion **fail** once, revert, quote the failure. An absence check first proves the right screen; no main assertion only inside an `if` |
| A test fails and then passes with no change | `[R-FLAKY]`: it is flaky, not passed: report it and find the cause (often the product). Never add a retry, wait or timeout as the fix; repeat only to measure |
| Running tests | `[R-SCOPE]`: only what the task touches (isolated test/spec); full regression only on the operator's explicit request. A change to a shared page object, step or fixture also runs its dependents, or lists them as not run |
| A request lists tests to write | `[R-TRIAGE]`: triage (what, where, which data) approved by the operator before writing any test; each one states the risk it covers, with negative and boundary cases and no duplicates |
| Own isolation mark without the operator's "ok" | `[R-LOCK]`: the session is locked: no other test is written or run until that one is validated or released |
| A throwaway diagnostic is needed | `[R-SCRATCH]`: a `zz-*` file outside the canonical suite or a script in the scratch folder, deleted before the turn ends |
| A test needs data or state | `[R-TIMELESS]`: it creates or discovers its data, passes alone and in any order, and resets shared state (account, device, network) **before** it starts; `[R-DATA]`: names, users and values come from the shared modules or the environment file, never a literal |
| Running against a build of the product | `[R-ARTIFACT]`: only an identified build (versioned artifact, CI build, deployed version), named in the result |
| A test finds a product defect | `[R-FINDING]`: record it at once with evidence (`[R-REPORT]`) and open a request to the owning repository (`[R-REQOUT]`); never bend the test to the bug or skip it to go green (`[R-CAUSE]`). A known defect keeps asserting the **required** behavior, as an expected failure linked to the record |
| Planning coverage | `[R-COVERAGE]`: every feature in the inventory maps to a test or to an explicit, dated gap |
| Citing a test, and closing a turn that touched tests | `[R-TEST-ID]`: `<file> › <suite> › <title> [project]`; `[R-WHO]`: list each test touched, the active isolation marks and any leftover file or process |
<!-- /QA -->

<!-- DEV -->
### 0.3 DEV profile — always check `[R-CHECK-DEV]`
| When | Check |
|---|---|
| Implementing a feature or a fix | `[R-TDD]`: a fix carries a test **seen failing** before it; a feature has tests for its acceptance criteria and one error path; an authorization change also tests the **denied** path. Run the tests that cover the touched code, not only the new one |
| Writing or changing error handling | `[R-ERRPATH]`: never swallow an error or return a default, mock or placeholder in its place unless the contract says so; a changed handler has a test of its error path |
| Before declaring done or proposing a commit | `[R-GATES]`: {{DEV_GATES}} green **on the final diff**, reported as `[R-RESULT]`; CI runs the same commands; a red gate is reported, never hidden |
| Changing a contract others consume (API, schema, event, public interface, automation id) | `[R-CONTRACT]`: record it in `PROJECT_CONTEXT.md` and notify the consumers (their queue, `[R-QUEUE]`) in the same turn; a breaking change only with the operator's approval |
| Touching auth, data access, config or secrets | `[R-SEC]`: no secret or key in the repository (git-ignored files only); the client is untrusted, validate at the boundary |
| Creating or renaming a UI element an automation suite uses *(delete if no UI)* | `[R-TESTID]`: stable automation id, listed in the inventory in the same commit |
| Validating a flow against data | `[R-REALENV]`: the real development environment, never a mock or assumption; a mock only when the environment is confirmed unreachable |
| Applying to a remote environment | `[R-ENV]`: the shared development environment only after local gates are green; production only on the operator's explicit request. An applied migration is never edited: the fix is a new one |
| Any change to what ships (code, resource, text, build file) | `[R-VERSION]`: bump the version in the same change, by the project's scheme |
| Creating or changing a UI element *(delete if no UI)* | `[R-UISTD]`: reuse the design-system components and tokens; never a one-off style |
| Before deploying or installing where QA runs (shared device, environment) *(delete if QA shares none)* | `[R-QACHECK]`: check that the test suite is not running there; if it is, wait or ask |
| A delivered change needs live validation | `[R-HANDOFF]`: in the same turn, publish an identified build and open a test request in the QA repository's queue (`[R-REQOUT]`), stating what the build did **not** validate |
<!-- /DEV -->

---

## 1. Agent governance

### 1.1 Conduct `[R-GOV]`
| Anchor | Rule |
|---|---|
| `R-EVID` | Before coding: logs, real error, real code. Never guess. Missing input → ask the operator. |
| `R-CRIT` | Critically assess every technical suggestion from the operator; if there is a more robust approach, raise it before implementing. |
| `R-PLAN` | Architecture changes only with explicit approval. Pre-authorized without asking: syncing docs after a change (`[R-SYNC]`). |
| `R-DELTA` | A fix = the smallest delta; refactoring is a separate proposal, never in the same diff as the fix. |
| `R-CAUSE` | Separate system defects from test/environment defects; never force green. |
| `R-ISSUE` | The issue/task identifier is the one the operator states in chat, never inferred from pasted text. |
| `R-COMMIT` | Conventional Commits; {{COMMIT_ATTRIBUTION}}. |
| `R-COMMENT` | Comments, docs and commits always in {{LANGUAGE}}. |
| `R-INCR` | Discovered a behavior, contract or fragility → record it in `.agents/` in the same turn, in the `[R-DOC]` format. |
| `R-TOUCHED` | Every turn summary lists what was created/changed (file, identifier), without waiting to be asked. |

### 1.2 Diagnostic budget `[R-DIAG]`
| Trigger | Limit | Action when reached |
|---|---|---|
| Same presumed root cause | 2 attempts in a row | stop and escalate |
| Fix attempts on the same target | 3, even with new evidence | ask the operator: continue, rescope or declare unfeasible |
| Expensive investigation (real environment, repeated runs) | state an estimate when starting | proactive check-in when exceeded |
| Reading/searching without a formed hypothesis | 5 to 8 calls per turn | stop, report the executive diagnosis and align |
- Measurement and diagnostic techniques: **§1.2.1**, on demand.

### 1.3 Execution `[R-RUN]`
- {{RUN_COMMANDS}}
- Never edit the operator's configuration files ({{OPERATOR_FILES}}); pass flags on the command line.

### 1.4 Multi-session `[R-MULTI]`
{{MULTI_SESSION}}

### 1.5 Documentation sync `[R-SYNC]`
- Created/changed/removed a {{INVENTORY_UNIT}} → in the same turn: `PROJECT_CONTEXT.md` §1 (counts) and §10 (inventory); every line `Grep 'R-COUNT'` finds (`[R-COUNT]`): `ROADMAP.md` §1, README summary line, Executive Summary and test distribution table, following `[R-README]` (§7).
- Delivered backlog item → leaves `ROADMAP.md` §2/§5 and becomes ≤ 3 lines in `LOGS.md` §2.
- Closed request (`[R-QUEUE]`: done, refused, passed, failed) → stays in the queue until the requester adds `- **Ack:** YYYY-MM-DD` (so the requester's watcher sees the closing status); then the queue owner moves it to `LOGS.md` §1 as 1 line (`<ID> (<origin>) · <status>: <result>`). `ROADMAP.md` §1 lists only open or unacknowledged requests.
- Change to a skill, hook or agent tool → README (agents section) in the same turn.

### 1.6 Isolation and skip lifecycle `[R-ONLY]`
- Isolation marks in this project: {{ISOLATION_MARKS}} (e.g. `it.only`/`describe.only`, `@wip`, `test.only`); skip marks: {{SKIP_MARKS}} (e.g. `it.skip`, `@skip`, `test.fixme`).
- A new or changed test runs isolated until the operator says "ok" (sign-off). Then the mark is removed and the sign-off goes to `LOGS.md` §1 (1 line).
- An isolation mark is **never committed**: `pre-commit` blocks on it. While active, it shows in `ROADMAP.md` §1 and as `[ONLY]` in the inventory.
- A skip needs a reason and a re-enable condition, recorded as `[SKIP]` in the inventory and in `ROADMAP.md` §1. Never skip to force green (`[R-CAUSE]`).
- Never add or remove marks that belong to another session or to the operator.

### 1.8 Canonical count `[R-COUNT]`
- Canonical count = one per test case: each {{COUNT_UNIT}} (e.g. `it()`, `test()`, `Scenario`) and each `Examples` row or parametrized case. Never `describe`/`context`, never the browser/device matrix or repetitions.
- **Scope:** every automated test of the repository is in the total: unit, integration, API, E2E, database and tests of the project's own tools, with one subtotal per type. What is not a test (screens, migrations) stays out of the counts table.
- Executions (per browser, device or mode) may be reported, always labeled as executions, next to the canonical count.
- **Source:** the Total row of `PROJECT_CONTEXT.md` §1. `ROADMAP.md` §1 and the README state the same number.
- **Anchors:** every line that states the total ends with `<!-- R-COUNT -->` (in a table, inside the last cell); one that states the count of a type, with `<!-- R-COUNT: <type> -->`, where `<type>` is the row label in that table. Valid in any `.md` (README, badges, `docs/`); the docs lint compares each one with the source. New mention of the count = its anchor in the same edit.
- Never write the count where an anchor cannot go: code blocks, diagrams, `package.json`. History (`LOGS.md`, `CHANGELOG.md`) keeps the number of its day, with no anchor.
- Recount (Grep, or the runner's list mode when there are parametrized cases) whenever a test is created, changed or removed (`[R-SYNC]`).

---

## 2. Canonical flows

### 2.1 Create or change a {{INVENTORY_UNIT}} `[F-CREATE]`
0. **Check the Map** and open the topic's cold sections before any step.
1. **Does it already exist?** Grep `PROJECT_CONTEXT.md` §10 and `LOGS.md` (something removed/discarded on purpose is not recreated).
2. **"Suggested" contract/behavior** → measure it on the real system before writing.
3. **Write** following §3.
4. **Validate** ({{RUN_COMMANDS_SHORT}}) → docs `[R-SYNC]`.

### 2.2 Fix a failure `[F-FAIL]`
0. Read the evidence ({{FAILURE_EVIDENCE}}). Open the cold sections the Map associates with the symptom before proposing a fix.
1. Classify: environment/infra · contract · logic · test/mock. First step for each category in §2.3.
2. Minimal fix `[R-DELTA]` → validate only the target → report `[R-REPORT]`.

### 2.4 Failure report to the operator `[R-REPORT]`
Required: (1) category; (2) evidence; (3) probable root cause (1 to 3 ranked hypotheses); (4) proposed action; (5) collateral impact. "It seems that…" is forbidden.

---

## 3. Writing standards

### 3.1 Structure `[R-POM]`
- {{STRUCTURE_PATTERNS}}

---

## 6. Project specifics for the skills `[R-SKILL]`
> The `init-project-context`, `update-context` and `pre-commit` skills (`.agents/skills/`) are generic: whatever is specific to this repository lives here, and each skill reads its own subsection before acting.
> **ROADMAP map** (only if `ROADMAP.md` is not numbered like the template, where §2 = backlog table, §4 = uncommitted changes per session, §5 = item details; the lint requires it then): `**ROADMAP map:** backlog table §N · item details §N · session rows §N (or: none, single session) · queues §N`. The skills use these numbers instead of the template's.

### 6.1 `init-project-context`
1. {{SESSION_START}}
2. Besides the hot part of the 3 files, read `PROJECT_CONTEXT.md` §10.0 (index, tagged `[HOT]`).
3. In the report: measured state ({{STATE_CHECK}}), P0/P1 only by the titles in the `ROADMAP.md` §2 table.
- §6.2–§6.4 live in the cold part: only their skill reads them.

---

<!-- end-hot -->

# On-demand sections (cold) — open through the Map; original numbering preserved

### 6.2 `update-context` (cold: read by the skill itself)
- Counts in `PROJECT_CONTEXT.md` §1 and in every line with an `[R-COUNT]` anchor; inventory in §10.x; README when it has a coverage/architecture section.
- Sign-off/validation → `LOGS.md` §1 (1 line). Delivery → `LOGS.md` §2 (≤ 3 lines).
- Before closing: {{SESSION_CLOSE}}; `{{LINT_CMD}}`.

### 6.3 `pre-commit` (cold: read by the skill itself)
- Environment flags required at commit time: {{COMMIT_FLAGS}}.
- **Branches:** the main branch is `main` and changes only through a pull request. A large feature (several items or sessions) gets one feature branch that collects the work; everything else is a short branch and its PR at once. Names: `<type>/<short-name>`.
- **Merge policy:** {{MERGE_POLICY}}
  - Values: `auto-on-green` (the agent merges when CI is green; a PR with no CI check waits for the operator) · `manual` (the operator always merges) · the operator's own rule, in one sentence. Asked once, by `init-project-context`.
- **Merge:** squash, with the PR title as the commit title, and the branch is deleted. Never merge a red PR, one in conflict or one with a pending review or question.
- Message: Conventional Commits, {{LANGUAGE}}, {{COMMIT_ATTRIBUTION}}; single quotes inside the message.
- Blocking checks: `{{LINT_CMD}}` green; {{EXTRA_CHECKS}}.

### 6.4 `request-monitor` (cold: read by the skill itself; delete if the project has no request queues)
| Label | Direction | File (`ROADMAP.md` of…) | Prefixes | Statuses watched |
|---|---|---|---|---|
| incoming | {{QUEUE_IN_FROM}} → here | `.agents/ROADMAP.md` §6 | {{QUEUE_IN_PREFIXES}} | `open,in-triage,acked` (`acked` = the requester acknowledged it: archive it to `LOGS.md` §1) |
| results | here → {{QUEUE_OUT_TO}} | {{QUEUE_OUT_FILE}} | {{QUEUE_OUT_PREFIXES}} | `done,refused` (test requests: `passed,passed-partially,failed,blocked`) |
- Specs (the watcher's arguments; the docs lint reads the `results` ones to check your Acks): `"incoming|.agents/ROADMAP.md|{{QUEUE_IN_PREFIXES}}|open,in-triage,acked" "results|{{QUEUE_OUT_FILE}}|{{QUEUE_OUT_PREFIXES}}|done,refused"`.
- Handled on its own: {{QUEUE_AUTO}}. Always asks the operator: {{QUEUE_ASK}}.

### 1.2.1 Measurement and diagnostic techniques `[R-DIAG]` (cold)
- (no lessons recorded yet — 1 line per lesson: symptom → cause → rule, date, issue/PR)

### 1.7 Inspection tools `[R-TOOLS]`
| Tool | Use |
|---|---|
| {{TOOLS}} | |

### 2.3 Failure signatures (Grep the log/error)
| Symptom | Probable cause |
|---|---|
| (no signatures recorded yet) | |

<!-- QA -->
### 3.3 Mocks and intercepts `[R-MOCK]`
| Rule | Why / symptom |
|---|---|
| Never mock the behavior under test | the test proves the mock, not the product |
| A mock reproduces a measured response; an unknown route fails loudly, never an invented default | an invented answer hides a contract change |
| The result names the mode (mocked or real) | a mocked pass is not a pass against the real system |

### 3.4 Minimum schema per route (mocks and fixtures) `[R-SCHEMA]`
| Route / context | Required — pitfall |
|---|---|
| (no records yet) | |

### 3.5 Selectors and synchronization `[R-SEL]`
- Hierarchy (declare the project's own; default): (1) `data-testid`; (2) role or scoped accessible text; (3) stable partial attribute/class. Tree-coupled selectors are forbidden.
- Static `wait(time)` is forbidden.

### 3.6 Anti-false-positive `[R-AFP]`
- No main assertion only inside an `if`; guarantee test data or assert the empty state explicitly.
<!-- /QA -->

<!-- DEV -->
### 3.7 Architecture and implementation lessons `[R-ARCH]`
| Layer / topic | Rule | Why |
|---|---|---|
| (no lessons recorded yet) | | |
<!-- /DEV -->

## 4. System heuristics `[R-UI]`
### 4.1 {{AREA_1}}
- (no heuristics recorded yet)

## 5. Reports, runner and diagnostics `[R-ERR]`
- {{FAILURE_ARTIFACTS}}

---

## 7. Public README standard `[R-README]`
> One standard for every repository of {{OWNER}} that uses ACF. Changing it means changing it in all of them in the same round, never in one alone. Delete this section only if the project has no public README.

- **Language:** {{README_LANGUAGE}}. A codebase in another language gets a one-line "Language Note" right after the summary line.
- **Title:** `# <emoji> <Project name> — <one-line scope>`. No version in the title: versions live in the Roadmap.
- **Badges** (`style=for-the-badge`, one per line, in this order): (1) live CI status (`img.shields.io/github/actions/workflow/status/<owner>/<repo>/<workflow>.yml?branch=main&label=CI`), only when CI runs on hosted runners — never a static badge that looks like a status; (2) main tool with the version from the manifest; (3) language or runtime; (4) at most 2 differentiators (one with a test count has its `[R-COUNT]` anchor); (5) `AI Governance-ACF` last, linking to `#-ai-agent-governance-agents`.
- **Summary line** under the badges: `> **<N> tests · <M> executions** · <targets> · <one sentence of scope>`. N = canonical count (`PROJECT_CONTEXT.md` §1, `[R-COUNT]`); M only when the suite runs on more than one browser or device. Never "CI green" in text: the badge shows it.
- **Sections, fixed order** (optional ones may be absent, never reordered): `⚡ Executive Summary` → `🔍 Code Tour` → `🏗️ Architecture` → `🧪 Test Distribution` → `🩺 Failure Diagnostics` (optional) → `⚙️ Getting Started` → `🔄 CI/CD` → `🤖 AI Agent Governance (`.agents/`)` → `🔮 Roadmap` (optional) → `👤 Author`. Anything else goes as a `###` inside the closest section.
- **Executive Summary:** table `| Capability | Implementation | Result |`, 5 to 8 rows. Result = a measured fact (count, before → after, threshold) whose source is in `.agents/` or in CI. A number without a measurement is not written.
- **Tone:** facts over adjectives. Never "production-grade", "enterprise-grade", "state-of-the-art", "world-class", "comprehensive", "zero <x>", "self-healing", "ROI".
- **Test Distribution:** one row per spec/feature with its count; the **Total** row equals `PROJECT_CONTEXT.md` §1. The test-by-test inventory stays in `PROJECT_CONTEXT.md`, not in the README.
- **AI Agent Governance:** one paragraph + the 4-file table (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`) + the skills and the docs lint command.
- **Author:** the same block, character for character, in every repository of the owner: {{README_AUTHOR}}. Then one license line that matches the `LICENSE` file (or states that no license is granted).
- **Privacy:** no company, client or product name of a real system, no real URL, host, credential or personal data, no screenshot with real data.
- **Sync (`[R-SYNC]`):** the summary line, the Test Distribution total and any other line with the count carry the `[R-COUNT]` anchor (§1.8); a count change updates all of them in the same turn; the turn summary names any other repository that repeats the number (portfolio index, profile README), never edited from here. Tool version bump → badge. CI change → CI/CD section and badge.
