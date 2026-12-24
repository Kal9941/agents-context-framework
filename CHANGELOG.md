# Changelog

All notable changes to the Agents Context Framework templates. Versions follow [Semantic Versioning](https://semver.org/): a **major** bump means a project built from an older template needs attention when upgrading.

Each project records the template version it came from in the header of `.agents/AGENTS.md` (`ACF template: vX.Y.Z`). To upgrade, read every entry above that version.

## For the agent that maintains ACF

`### Agent rules` in each entry is the history of your own instructions: what an agent was told to do in that version, and why it changed.

- Before you add, change or remove a rule, `Grep` its anchor here. Do not bring back what a version removed, or undo a change, without a reason that answers the one recorded.
- When a rule changes, write one line under `### Agent rules` of the version in progress: the anchor, what the agent must do now, and why. No rule changed → say so in one line. `npm test` fails when a version has no such section or a rule of the template is in none of them.
- A published entry is corrected only when it is wrong, never rewritten to match a newer rule.
- A version changes four places together: `package.json`, `ACF_VERSION` in `lint-agents.js`, the header of `templates/AGENTS.md` and the README badge.
- The README is the page of a product, read first by people who do not know ACF: it is the declared exception to the section order of `[R-README]`. The manual is in `docs/`. State what each number is compared with, and claim nothing that was not measured. `npm test` checks its test count, its links and the rules in `docs/rules.md`.
- Before every commit in this repository, a reviewer checks the whole change: an agent that did not write it, with read-only access, told to try to prove it wrong (claims, commands, tests, links, lost content, private data). Fix what it finds, have the reviewer check every fix that changes a claim, a command or code, run `npm test` and `npm run docs:lint` again, and only then commit. This rule is for this repository only: it is not in the template, and the projects that use ACF do not inherit it.
- After the merge of a new version, in the same turn: tag `vX.Y.Z` on the merge commit and publish the GitHub release `vX.Y.Z — <what changed>`, with the text of its entry as the body. Every version has one release.

**Pending** (delete the line when it is done; start one only when the operator asks):

- Compare the same tasks with and without ACF: success, tokens and cost. Show the operator a plan with the estimated token cost before running anything. Until it is done, the README keeps saying that it was not; then publish the result there, whatever it is.
- Upgrade to the current version the 3 private projects, which are not on the machine where the 7 public ones were upgraded.

## [2.12.0] — 2026-12-24

Two decisions the agent was making alone. In a new project it chose the programming language: the quick start told it to fill in every placeholder, the stack included, before the startup skill ran. And it chose the model of its subagents: in the local history of one machine, sessions on Opus made 142 subagent calls, and 5 asked for Fable, a more expensive model, all for code review (2 confirmed as resolved to Fable).

### Added
- `init-project-context` asks once for the language, the main framework and the test tool of a project with no code, and records them in `PROJECT_CONTEXT.md` §2, marked `(chosen by the operator)`. In a project with code it reads them from the files.
- `init-project-context` sets `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` in `.claude/settings.json` when it is missing (Claude Code 2.1.257 or later). Tried once with the same prompt in a Haiku session: without it, the subagent ran on Sonnet, as asked; with it, on Haiku.
- 2 tests (124 in all).

### Changed
- README and setup guide: the stack of a project with no code and the merge policy are left for `init-project-context` to ask, not for the agent to fill in.

### Agent rules
- New `[R-STACK]`: in a project with no code, ask the operator for the language, the main framework and the test tool before the first line of code. Why: the agent chose them without asking.
- New `[R-SUBMODEL]`: a subagent runs on the session's model; pass another one only when the operator asks for it. Why: code reviews were sent to a more expensive model. The cost: 40 of the 142 calls asked for Sonnet or Haiku, and such calls now run on the session's model too; the operator chose this over allowing cheaper models.

### Upgrading from 2.11.x
- Copy `lint-agents.js` and `skills/` (`npm run sync:projects -- --write`, and with `--global` for `~/.claude/skills`); set the header to v2.12.0 and add the `[R-STACK]` and `[R-SUBMODEL]` rows to `AGENTS.md` §0.
- Add the setting to `.claude/settings.json`, or once to `~/.claude/settings.json` for all your projects (setup guide, step 4). If `.claude/` is ignored by git, prefer the second.

## [2.11.0] — 2026-12-23

No new rule: it makes what already exists work. An audit of 7 projects, 481 CI runs and 63 local sessions found `check-tests.js` copied to every project and called by none, outdated skills in the user's folder that nothing reported, and 58% of the token cost in requests with more than 200k tokens of context.

### Added
- `guards/warn-context.js`: Claude Code hook that tells the operator, and only the operator, when the session passes 200k tokens of context and at every 100k after that.
- `root/AGENTS.md`: short pointer for the root of the project. Tools that read a root `AGENTS.md` on their own find `.agents/` even when nobody runs the startup skill. Subagents are told not to run it.
- `npm run sync:projects`: updates the copies of the linter, the skills and the installed guards (`--write`; without it, only shows). `--global` does the same for `~/.claude/skills`. It never commits and never touches `.agents/*.md`.
- `npm run check:projects` also reports outdated global skills and test counts published in another README that differ from the project's.
- `lint-agents.js` fails on an impossible or future date, on a Reading map row with no "Read when" and on a docs lint that only a comment of the workflow mentions. It warns, without failing, about an installed guard that nothing calls and a common rule missing from the hot part.
- 15 tests (120 in all).

### Changed
- `check-tests.js` also lists an isolation mark and a bare `return` added to an existing test, and changes in Kotlin source sets such as `commonTest`; it ignores changes in comments only.
- `ask-destructive.js` also asks before: `git checkout <file>` without `--`, `rimraf`, `gh api -X DELETE`, `docker system prune --volumes`, `supabase projects delete`, `robocopy /MIR`, `rsync --delete`, `git update-ref -d` and `git reflog expire`. Replayed over 11,500 commands of the local history, it asks no more often than before.
- README: tokens estimated at 2.3 characters each, measured, not 4. The amounts were about 1.75 times too low; the percentages do not change.

### Agent rules
- No rule changed. The root `AGENTS.md` only points to `.agents/`: never write a rule in it.

### Upgrading from 2.10.x
- In this repository: `npm run sync:projects -- --write` and `npm run sync:projects -- --global --write`; set the header of each project to v2.11.0.
- Copy `root/AGENTS.md` to the root of the project. If it already has an `AGENTS.md` or `CLAUDE.md` there, add the lines to it instead.
- Call `check-tests.js` on pull requests, as a warning, in the job that runs `check-commits.js` (it has the full history).
- Copy `guards/warn-context.js` and add its hook (README, Getting Started, step 4).

## [2.10.0] — 2026-12-23

Found when comparing the test counts of 7 projects: the places that state the count were defined, but nothing compared them. A database project said 447 in its README and 420 in its memory, because the tests of its tooling were left out of one of them.

### Added
- Count anchors: a line that states the test count ends with `<!-- R-COUNT -->` (invisible on GitHub), or `<!-- R-COUNT: <type> -->` for the count of one type. `Grep 'R-COUNT'` finds every line to update.
- `lint-agents.js` fails when:
  - the `PROJECT_CONTEXT.md` §1 table has no anchored Total row, or its rows (or its `Subtotal` rows) do not add up to it;
  - `ROADMAP.md` §1 or the README does not state the total with its anchor, or repeats it without one (totals under 10 are not searched for);
  - an anchored line in any markdown file of the repository says another number, or names a type that is not in the table. `LOGS.md`, `CHANGELOG.md`, `docs/superpowers/` and code blocks are not read.
- 9 tests (105 in all).

### Changed
- The README said the linter had 41 tests in one place and 56 in another; both now give the real number.

### Agent rules
- Changed `[R-COUNT]`: the total covers every automated test of the repository, unit tests and tests of the project's own tools included, with one subtotal per type; every line that states a count carries its anchor, written in the same edit. Why: the scope was not defined, and a count repeated in a new place was forgotten.
- Changed `[R-SYNC]` and `[R-README]`: after a count change, update every line `Grep 'R-COUNT'` finds, not a fixed list of places.
- Changed `pre-commit` §3: a diff that adds or removes tests needs a recount. Why: the lint compares the documents with each other, not with the code, since counting needs each stack's runner.

### Upgrading from 2.9.x
- Copy `lint-agents.js` and `skills/`; set the header to v2.10.0; merge §1.8, the new `[R-COUNT]` row of §0 and the changed lines of §1.5, §6.2 and §7 of `AGENTS.md`.
- Recount with the runner and make the §1 table of `PROJECT_CONTEXT.md` hold tests only: a row that is not a test (screens, migrations) moves to another table or out. Put `<!-- R-COUNT -->` in the last cell of the Total row.
- `Grep` the current total **and the old ones** in every `.md` and anchor each line that states the count today. The lint finds an unanchored repetition only in the README and in §1 of the two files, and only when it has the current number.

## [2.9.0] — 2026-12-22

A stable release: an audit of the linter, the guards, the skills and the texts, each defect reproduced before it was fixed. It started with cold sections that three projects had written and no session could find, because the Reading map did not list them.

### Added
- `lint-agents.js` fails when a numbered cold section of `AGENTS.md` or `PROJECT_CONTEXT.md` has no row in the Reading map, when a row points to a section that does not exist, when one of the four files is missing, and when a request has no known status.
- `ask-destructive.js` also asks before: `git push origin :branch`, a forced `checkout`, `switch`, `branch --delete` or `worktree remove`, `find <folder> -delete` with no filter, and PowerShell's `ri`, `del`, `rd` and `rmdir` with `-Recurse`.
- 24 tests (96 in all).

### Fixed
- `[HOT]` in backticks, as the template writes it, was not recognised: the §10.0 index never counted toward the hot ceiling, and the startup sizes in the README were too low. Measured again: 53% to 87% smaller, not 55% to 91%.
- The template's own Reading map had no row for §3.4 `[R-SCHEMA]`, and told the agent to open sections with `Grep '^### <no.>'`, which finds nothing for §5 and §7.
- `watch-queues.sh` lost statuses with words after them (`done in PR 12`), read `passed-partially` as `passed`, did not know `in-triage`, and did not report a status that came back after the queue had no match.
- `lint-agents.js`: headings and markers in code fences counted as real; the queue summary was compared in one spelling only, and not at all once the queue was empty; a session row failed in another worktree or with backslashes; a bold ID in the backlog table was not read; "total" counted characters, not bytes.
- `ask-destructive.js` missed git with a quoted path (`git -C "C:/My Projects/x" reset --hard`), commands split over lines and commands after a single `&`; it asked about any PowerShell delete with `-Force`.
- `check-commits.js` took a co-author called Claudemir for an AI. `check-projects.js` showed ✅ when the linter crashed.
- `pre-commit` listed the branch, push and PR commands but not the commit.

### Agent rules
- Changed `[R-DOC]`: every numbered cold section has its row in the Reading map; write or delete both together. Why: lessons with no row were never opened again.
- Changed the Reading map instruction: open a section with `Grep '^#+ <no.>'`, not `'^### <no.>'`. Why: some sections are `##`.
- Changed `pre-commit` §6: stage the delivery's files by name and commit before the push. Why: the commit was missing from the sequence.

### Upgrading from 2.8.x
- Copy `lint-agents.js`, `skills/` and `guards/`; set the header to v2.9.0 and change the `Grep` in the Reading map.
- Run the lint and add the missing Map rows, each with a concrete "Read when". If the hot part is now over its ceiling because of a `[HOT]` index, move detail out of the index instead of raising the ceiling.

## [2.8.0] — 2026-12-22

Found when committing one change to 7 projects: some committed straight to the main branch, some opened a PR the agent merged, some a PR the operator merged, on `master` or `main`. The template left the whole policy to each project.

### Added
- `AGENTS.md` §6.3 `**Merge policy:**`: `auto-on-green`, `manual` or the operator's own rule. `init-project-context` asks once, on the first start of the project, and records the answer; `pre-commit` follows it. With `auto-on-green`, a PR with no CI check still waits for the operator.
- `guards/check-commits.js`: fails on a commit or PR title that is not a Conventional Commit and on an AI attribution.
- `lint-agents.js` fails when `AGENTS.md` has no `**Merge policy:**` line (pt-BR: `**Política de merge:**`).
- 5 tests (70 in all).

### Changed
- `AGENTS.md` §6.3 has a default branch policy instead of the `{{BRANCH_POLICY}}` placeholder: `main` changes only through a PR, a large feature gets its own feature branch, everything else a short one; squash merge, branch deleted.
- `[R-COMMITOK]`: the approval of a commit covers push, PR and merge, unless the merge policy is `manual`.

### Agent rules
- Changed `[R-COMMITOK]`: the operator's approval of a commit now covers push, PR and merge, unless the merge policy is `manual`. Why: each repository merged in a different way.
- Changed `[R-SKILL]` §6.3: change `main` only through a PR; merge by the `**Merge policy:**` line; when the line is missing, ask the operator once and record the answer.
- Changed `[R-COMMIT]`: now backed by `guards/check-commits.js`.

### Upgrading from 2.7.x
- Copy `lint-agents.js`, `skills/` and `guards/`; set the header to v2.8.0.
- Replace the branch policy of §6.3 with the template's lines, or keep the project's own, and add the `**Merge policy:**` line (`init-project-context` asks for it).
- Optional: run `check-commits.js` on pull requests (README, Getting Started, step 4), and in the GitHub settings allow only squash merges, with the PR title as the commit title.

## [2.7.0] — 2026-12-22

The `ask-destructive.js` hook stopped the agent too often. Replaying the shell commands of the local session history through it showed that most prompts were for temporary folders, a local database reset or text that only mentioned a command. On the commands of the two busiest days, prompts fell from 50 to 16. Reading the queue rules side by side also turned up three contradictions.

### Changed
- `guards/ask-destructive.js` no longer asks for:
  - a recursive delete inside the system's temporary folder, variables set in the same command included (`S=…; rm -rf "$S/x"`), of a build folder or part of it, of `.superpowers/sdd` or of a `zz-*` throwaway;
  - `supabase db reset` on the local database (`--linked` and `--db-url` still ask);
  - text: commit messages, heredocs written to a file, `echo`/`grep` arguments, comments. Text piped to a shell or a database client is still checked.
- `[R-DESTRUCT]`: no need to ask when nothing is lost.
- `[R-QUEUE]`: the filter for open requests includes `in progress` and `blocked`, as in `ROADMAP.md` §6.

### Fixed
- `guards/ask-destructive.js` now asks for `bash -c "rm -rf …"`, `… | xargs rm -rf` and `git rm -f`, which got through; a multi-line `DELETE … WHERE` and a redirection after `rm -rf node_modules` no longer ask.
- `request-monitor` told the requester to acknowledge a `blocked` request, which the lint rejects and the watcher reported as ready to archive. A `blocked` request is pending: no `Ack` until it closes, and the watcher keeps reporting it as `blocked`.
- `watch-queues.sh` and `lint-agents.js` took an empty `- **Ack:**` line for an acknowledgement; it needs the date.
- 8 tests (65 in all).

### Agent rules
- Changed `[R-DESTRUCT]`: do not ask when nothing is lost (temporary folders, build output, throwaways of the session, a local database rebuilt from migrations). Why: most prompts were for things nobody would miss.
- Changed `[R-QUEUE]`: read `in progress` and `blocked` as open too; never write an `Ack` on a `blocked` request, and always date the `Ack`.

### Upgrading from 2.6.x
- Copy `lint-agents.js`, `skills/` and `guards/`; set the header to v2.7.0.
- Merge the `[R-DESTRUCT]` and `[R-QUEUE]` rows of `AGENTS.md` §0.
- An `Ack` with no date no longer counts: add the date. Remove an `Ack` from a `blocked` request.

## [2.6.0] — 2026-12-21

Rules for failures seen repeatedly in coding agents, from published studies, vendor documentation and developer forums (Hacker News, GitHub issues). Context files cost tokens and [do not raise the success rate by themselves](https://arxiv.org/html/2602.11988), so each rule targets one visible failure, and two of them come with a script, because users report agents ignoring them when they are only written down.

### Added
- `AGENTS.md` §0, every project:
  - `[R-TESTGUARD]`: an existing test changes only for a stated reason, never to go green. On [ImpossibleBench](https://arxiv.org/html/2510.20270v1) agents given impossible tasks often edited the tests.
  - `[R-DESTRUCT]`: destructive operations need the operator's OK for that exact target, in any environment ([one report of lost work](https://github.com/anthropics/claude-code/issues/34327)).
  - `[R-REUSE]`: search before creating; a replacement removes what it replaces ([duplication trend](https://www.gitclear.com/write_only_mode_ai_research), vendor data).
  - `[R-DEPS]`: confirm, pin and name every new dependency ([invented packages](https://arxiv.org/html/2406.10279v1)).
  - `[R-RESULT]`: a run is reported as command + passed / failed / skipped / flaky / not run; zero tests executed is not a pass.
- `AGENTS.md` §0.2 QA: `[R-FLAKY]`: a pass on retry is flaky, not passed. In [Chromium](https://arxiv.org/html/2302.10594) more than a third of regression faults were triggered by tests that were flaky at some point.
- `AGENTS.md` §0.3 DEV: `[R-ERRPATH]`: no swallowed errors or silent defaults; a changed handler has a test of its error path ([study](https://arxiv.org/abs/2612.02421)).
- `guards/ask-destructive.js`: Claude Code hook that makes the agent ask before commands that lose work or data.
- `guards/check-tests.js`: lists existing tests changed, deleted or skipped; warning by default, `--strict` to fail. `pre-commit` runs it when present.
- `check:projects` reports an outdated guard; a missing one is fine.
- README: section explaining every rule, kept in step with the template by a test.
- 10 tests (57 in all).

### Changed
- `[R-TDD]` asks for the outcome (test seen failing for a fix, acceptance criteria, error and denied paths, tests of the touched code) instead of the ritual. In a [small study](https://arxiv.org/html/2603.17973v2) a TDD-only prompt raised regressions, and naming the related tests lowered them. 'Then refactor' left: it contradicted `[R-DELTA]`.
- `[R-GATES]`: green on the final diff, reported as `[R-RESULT]`; CI runs the same commands.
- `[R-REAL]`: the real system gives selectors, shape and timing; the expected result comes from the requirement. In [three Python projects](https://arxiv.org/abs/2610.11835) 8% to 17% of LLM-generated regression tests enforced an injected fault and 2.4% to 4.8% revealed it.
- `[R-AFP]`: the main assertion is seen failing once before sign-off, and checks the effect, not only the message.
- `[R-TIMELESS]`: also independent of order, with shared state reset before the test ([Python study](https://arxiv.org/pdf/2101.09077): 59% of flaky tests were order-dependent). `[R-DATA]` moved into its row.
- `[R-SEL]`: a healed locator must be the same element; the hierarchy is the project's own. `[R-SCOPE]`: a change to a shared file also runs its dependents. `[R-TRIAGE]`: each test states its risk. `[R-FINDING]`: a known defect asserts the required behavior as an expected failure. `[R-MOCK]` (§3.3) starts with three rules.
- `[R-COUNT]`: one per test case, `Examples` rows and parametrized cases included (it was static blocks only, which most projects had already overridden).
- `[R-ENV]`: an applied migration is never edited.
- `[R-TESTID]`, `[R-UISTD]`, `[R-QACHECK]`: marked *(delete if …)* for projects with no UI or no environment shared with QA.

### Removed
- The `[R-ONLY]` row of §0.2 (already in §0 and §1.6); `[R-TEST-ID]` and `[R-WHO]` share one row.
- The `[R-ARCH]` row of §0.3: the Reading map already has that trigger and `[R-PLAN]` is in §0. §3.7 stays.

### Agent rules
- New, every project: `[R-RESULT]`, `[R-TESTGUARD]`, `[R-DESTRUCT]`, `[R-REUSE]`, `[R-DEPS]`. New, QA: `[R-FLAKY]`. New, DEV: `[R-ERRPATH]`. What each one asks and why is under Added.
- Changed: `[R-TDD]`, `[R-GATES]`, `[R-REAL]`, `[R-AFP]`, `[R-TIMELESS]`, `[R-SEL]`, `[R-SCOPE]`, `[R-TRIAGE]`, `[R-FINDING]`, `[R-MOCK]`, `[R-COUNT]`, `[R-ENV]` (see Changed).
- Removed: the duplicate `[R-ONLY]` row of §0.2 and the `[R-ARCH]` row of §0.3. Both rules remain, in §1.6 and §3.7: do not add the rows back.

### Upgrading from 2.5.x
- Copy `lint-agents.js`, `skills/` and `guards/`; set the header to v2.6.0.
- Merge the five new §0 rows (both profiles) and the changes of your profile (§0.2 QA, §0.3 DEV).
- `[R-COUNT]`: if the project counted static blocks only and has `Examples` or parametrized cases, recount. Skip a rule the project already has under another anchor.
- Delete the *(delete if …)* rows that do not apply.
- Optional: install the guards (README, Getting Started, step 4).

## [2.5.0] — 2026-12-21

Found when auditing the 7 projects changed in two days: three headers still said v2.3.0 with the 2.4.0 linter in place, three projects had stayed behind unnoticed, two `ROADMAP.md` headers were 4 and 7 days older than their `LOGS.md`, two backlog items waited for test results that had already arrived, a session row outlived its commit and three repositories never ran the lint on CI. The 2.4.0 lint passed on almost all of it.

### Added
- `AGENTS.md` §0 `[R-FRESH]`: no fact outlives its source; §0.1: how to upgrade a project.
- `lint-agents.js` fails when:
  - the ACF version in the `AGENTS.md` header is missing or is not the linter's own (`ACF_VERSION`);
  - the `ROADMAP.md` `Updated` date is older than the newest `LOGS.md` entry;
  - a `ROADMAP.md` §4 session row lists only files with nothing left to commit (needs git; not checked when `CI` is set);
  - the `ROADMAP.md` hot part waits for (`waits for`, `aguarda`, `espera`) a request that is closed or in no queue any more;
  - `AGENTS.md` lacks an anchor the session skills cite (`R-DOC`, `R-SYNC`, `R-DIAG`, `R-ONLY`, `R-COUNT`, `R-SKILL`);
  - the repository has GitHub workflows and none runs the docs lint.
- `npm run check:projects [-- <folder>]`: read-only check of every project next to the framework: linter and skill copies, and the current linter's result.
- 15 tests (47 in all).

### Changed
- `pre-commit`: the session row leaves in the commit that carries its files. Deleting it afterwards left the row in the repository until the next commit.
- `lint-agents.js`: the queue summary of a request in **another** repository must match only its outcome (closed, blocked). Requiring the exact status turned this repository red whenever the other one moved a request from `open` to `in triage`.
- `update-context`: new step 2b checks the status and the backlog against `LOGS.md`.

### Agent rules
- New `[R-FRESH]`: no fact outlives its source; status, version header and session rows change in the same turn as what they describe. Why: documents that looked right were days old.
- Changed `pre-commit`: delete the session row in the commit that carries its files, not after it.

### Upgrading from 2.4.x
- Copy `lint-agents.js` and `skills/` again, add the `[R-FRESH]` row to `AGENTS.md` §0 and set the header to v2.5.0.
- Run the lint and fix what it lists. A project whose rule has another name adds the ACF anchor next to it (e.g. `[R-WIP]` (= `[R-ONLY]`)).
- Add a CI step: `node .agents/lint-agents.js` (Node only, no install).

## [2.4.0] — 2026-12-20

Found on the three `jogo-forca` repositories: 7 closed and acknowledged requests left in a queue for up to 6 days, 3 test results never acknowledged, a hot queue summary that still said "open" for requests already passed, `ROADMAP.md` sections the generic skills cite by the wrong number, and a skill path that did not exist. The rules were written down; nothing enforced them.

### Added
- `watch-queues.sh`: a block with `- **Ack:**` is reported as `acked`, whatever its status. The owner lists `acked` in its incoming spec and archives at once; the requester's results spec stops seeing what it already acknowledged. 1 test.
- `lint-agents.js`, request queues (`[R-QUEUE]`):
  - a closed and acknowledged request still in this repository's `ROADMAP.md` fails (it belongs in `LOGS.md` §1); an `Ack` on a request that is not closed fails;
  - a request this repository opened elsewhere that is closed (`done`, `refused`, `passed`, `passed partially`, `failed`) without its `Ack` fails. The sibling queues come from the quoted `Specs:` line of `AGENTS.md` §6.4 and are skipped when the sibling repository is not checked out next to this one (CI);
  - the queue summary in the `ROADMAP.md` hot part fails when it gives a status its block does not have, or calls a request open after it left every queue; with a `**Queues**` line, every pending request must be named.
- `lint-agents.js`: a `ROADMAP.md` whose §2/§4/§5 are not the backlog table / session rows / item details needs a `**ROADMAP map:**` line in the hot part of `AGENTS.md` `[R-SKILL]`; the skills use its numbers.
- `lint-agents.js`: a folder or skill path under `.agents/` or `.claude/` quoted in `AGENTS.md` must exist.
- 9 lint tests (27 in all).

### Changed
- `AGENTS.md` §6: optional `**ROADMAP map:**` line; §6.4: incoming statuses `open,in-triage,acked` and a `Specs:` line (read by the watcher and the lint).
- `request-monitor`: archives `acked` requests on its own and keeps the queue summary in step with the blocks.
- `update-context`: new step 2a settles the queues (`watch-queues.sh --once`: archive, acknowledge, rewrite the summary) before the lint; all three session skills follow the `ROADMAP map`.

### Agent rules
- Changed `[R-QUEUE]`: the lint now blocks on it; archive an acknowledged request at once and keep the queue summary equal to the blocks. Why: the rule was written down and ignored for days.
- Changed `[R-SKILL]`: a `ROADMAP.md` numbered differently needs a `**ROADMAP map:**` line; use its numbers.

### Upgrading from 2.3.x
- Copy `lint-agents.js` and `skills/` again. Run the lint: it lists every queue item to archive or acknowledge.
- Add `acked` to the incoming spec of §6.4 and write the `Specs:` line if the project has none.
- If `ROADMAP.md` is numbered differently from the template, add the `**ROADMAP map:**` line to `AGENTS.md` §6 (hot part).

## [2.3.1] — 2026-12-14

### Added
- `request-monitor` reads pt-BR queues: `- **Situação:**` and Portuguese statuses (`em triagem`, `concluído em`, `recusado`, `passou parcialmente`, `bloqueado`…) are reported as the English ones; the skill has the equivalence table. 1 test (works under the `C`, `C.UTF-8` and `pt_BR.UTF-8` locales).

### Agent rules
- No rule changed. `request-monitor` reads queues in Portuguese; keep writing in the language of the project's memory.

## [2.3.0] — 2026-12-14

### Added
- `AGENTS.md` §0 (every project): `[R-START]`, `[R-SKILL-MANUAL]`, `[R-ASK]`, `[R-READ]`, `[R-REQOUT]`, `[R-BACKLOG]`, `[R-CHECKLIST]`, `[R-COMMITOK]`, `[R-PRIVATE]`.
- §0.2 QA: `[R-TRIAGE]`, `[R-LOCK]`, `[R-SCRATCH]`, `[R-TIMELESS]`, `[R-DATA]`, `[R-ARTIFACT]`, `[R-FINDING]` (replaces the defect row), `[R-COVERAGE]`, `[R-TEST-ID]`, `[R-WHO]`.
- §0.3 DEV: `[R-REALENV]`, `[R-ENV]`, `[R-VERSION]`, `[R-UISTD]`, `[R-QACHECK]`, `[R-HANDOFF]`.
- Rules taken from what the six production projects already enforce in their own §0.
- `request-monitor` skill (legacy pt-BR name `monitor-pedidos`) with `watch-queues.sh`: watches cross-repository request queues, handles what needs no operator decision, writes the `Ack`, renews until stopped. 3 tests.
- `AGENTS.md` §6.4 `request-monitor` (cold) with the queue table. New placeholders: `{{QUEUE_IN_FROM}}`, `{{QUEUE_IN_PREFIXES}}`, `{{QUEUE_OUT_TO}}`, `{{QUEUE_OUT_FILE}}`, `{{QUEUE_OUT_PREFIXES}}`, `{{QUEUE_AUTO}}`, `{{QUEUE_ASK}}`.
- README: "Multi-repository request queues" section (how it works, when to use it, why).

### Agent rules
- New, every project: `[R-START]`, `[R-SKILL-MANUAL]`, `[R-ASK]`, `[R-READ]`, `[R-REQOUT]`, `[R-BACKLOG]`, `[R-CHECKLIST]`, `[R-COMMITOK]`, `[R-PRIVATE]`.
- New, QA: `[R-TRIAGE]`, `[R-LOCK]`, `[R-SCRATCH]`, `[R-TIMELESS]`, `[R-DATA]`, `[R-ARTIFACT]`, `[R-FINDING]`, `[R-COVERAGE]`, `[R-TEST-ID]`, `[R-WHO]`.
- New, DEV: `[R-REALENV]`, `[R-ENV]`, `[R-VERSION]`, `[R-UISTD]`, `[R-QACHECK]`, `[R-HANDOFF]`.
- Why: they were already enforced, project by project, in six production projects.

### Upgrading from 2.2.x
- Merge the new §0 rows into the project's §0/§0.2/§0.3 (skip the ones the project already has under another anchor).
- Projects with request queues: copy `skills/request-monitor/` and fill §6.4; without queues, delete §6.4.

## [2.2.0] — 2026-12-14

### Added
- `AGENTS.md` §0.2 `[R-CHECK-QA]` and §0.3 `[R-CHECK-DEV]`: the always-check rules of each profile, in `<!-- QA -->` / `<!-- DEV -->` blocks next to the common §0. New anchors: QA `[R-REAL]`, `[R-SCOPE]`; DEV `[R-TDD]`, `[R-GATES]`, `[R-CONTRACT]`, `[R-SEC]`, `[R-TESTID]`. New placeholder: `{{DEV_GATES}}`.
- `[R-QUEUE]` (§0 and `[R-SYNC]`) and an optional `ROADMAP.md` §6 for request queues between repositories: only open requests stay in `ROADMAP.md`, read by `Grep` on the status; the requester acknowledges a closed request (`- **Ack:** YYYY-MM-DD`), then the queue owner moves it to `LOGS.md` §1 as 1 line.
- Lint: `LOGS.md` §1/§2 entries must start with a date and be newest first; a §2 entry has at most 3 lines; a backlog item delivered in `LOGS.md` §2 must not remain in the `ROADMAP.md` backlog table (partial deliveries and sub-items are ignored). 7 new tests (18).
- `LOGS.md`: "what goes where" note (§1 events and closed requests, §2 delivered backlog items only, §3 undated history).

### Changed
- `AGENTS.md` §6.2 (`update-context`) and §6.3 (`pre-commit`) moved to the cold part: only their skill reads them (`Grep '^### 6.2'` / `'^### 6.3'`). The `update-context` and `pre-commit` skills say so.
- Lint line ceiling: 600 characters in `ROADMAP.md` and `LOGS.md` (Grep returns whole lines), 1000 in the other files.
- `[R-ONLY]` row in §0 keeps only "never commit an isolation mark"; the sign-off flow moved to the QA profile.

### Agent rules
- New `[R-QUEUE]`: read only the open requests, acknowledge the results of your own, archive only after the `Ack`.
- New profile checklists `[R-CHECK-QA]` and `[R-CHECK-DEV]`, with `[R-REAL]` and `[R-SCOPE]` (QA) and `[R-TDD]`, `[R-GATES]`, `[R-CONTRACT]`, `[R-SEC]`, `[R-TESTID]` (DEV).
- Changed `[R-ONLY]`: §0 keeps only "never commit an isolation mark"; the sign-off flow is QA only.

### Upgrading from 2.1.x
- Add §0.2 and/or §0.3 (keep the profile that applies; merge with rows the project already has), the `[R-QUEUE]` row and the `[R-SYNC]`/`[R-DOC]` lines; move §6.2/§6.3 below the marker and add their Map row.
- Copy the new `lint-agents.js` and the skills. Run the lint: fix undated or misordered `LOGS.md` entries (undated history → §3), split §2 entries over 3 lines, remove delivered items from the backlog table and split lines over 600 characters in `ROADMAP.md`/`LOGS.md`.
- Projects with request queues: move closed requests to `LOGS.md` §1 (1 line each) and read the queues by `Grep` on the status.

## [2.1.0] — 2026-12-11

### Added
- `AGENTS.md` §7 `[R-README]`: public README standard (title, badge order, summary line, fixed section order, Executive Summary columns, tone, author block, license line, privacy, sync triggers), with a Reading-map row and a pointer from `[R-SYNC]`. New placeholders: `{{OWNER}}`, `{{README_LANGUAGE}}`, `{{README_AUTHOR}}`.

### Agent rules
- New `[R-README]` (§7): one standard for the public README; follow it before editing `README.md`.
- Changed `[R-SYNC]`: a count change also updates the README.

### Upgrading from 2.0.x
- Optional: copy §7 into the project's `AGENTS.md` (cold part), add its Reading-map row and fill the three placeholders. Nothing else changes.

## [2.0.0] — 2026-12-10

### ⚠️ Breaking changes
- Framework translated to English: templates, skills and lint messages.
- Skills renamed: `inicia-contexto-projeto` → `init-project-context`, `atualiza-context` → `update-context` (`pre-commit` keeps its name).
- Hot marker `<!-- fim-quente -->` → `<!-- end-hot -->`; tag `[QUENTE]` → `[HOT]`; "## Mapa de leitura" → "## Reading map".
- Placeholders renamed to English (`{{PROJETO}}` → `{{PROJECT}}`, `{{DATA}}` → `{{DATE}}`, …).
- Anchors renamed: `[R-PLANO]` → `[R-PLAN]`, `[R-CAUSA]` → `[R-CAUSE]`, `[R-COMENT]` → `[R-COMMENT]`, `[R-QUEMEU]` → `[R-TOUCHED]`, `[F-CRIAR]` → `[F-CREATE]`, `[F-FALHA]` → `[F-FAIL]`, `[R-ARQ]` → `[R-ARCH]`, `[ROTA]` → `[ROUTE]`.
- DEV block `[R-ARCH]` renumbered from §3.3 to §3.7 (it collided with the QA `[R-MOCK]` §3.3).
- npm script `lint:docs` → `docs:lint`.

**Upgrade path:** existing pt-BR projects keep working without migration — the lint and the skills accept the legacy marker, tag, map heading, `[R-COMENT]` and the `NÃO COMMITAR ainda` / `pronto para commit` states. Migrate when convenient.

### Added
- `[R-ONLY]` (isolation/skip lifecycle, §1.6) and `[R-COUNT]` (canonical count, §1.8) in `AGENTS.md`, with the `{{ISOLATION_MARKS}}`, `{{SKIP_MARKS}}` and `{{COUNT_UNIT}}` placeholders.
- `ACF template` version in the `AGENTS.md` header and this changelog.
- Lint: folder argument and `--template` mode; counts `[HOT]` sections in the hot ceiling; flags `[HOT]` above the marker, duplicated section numbers (same level) and unfilled `{{PLACEHOLDER}}` values.
- Lint test suite (`npm test`) and a CI workflow running lint and tests on every push and PR.
- README: Session Skills section (what each skill does, how to use it), skill install step, production projects table.

### Changed
- Lint `MAX_LINE` lowered from 5000 to 1000 characters.
- File locks are optional, defined per project in `[R-SKILL]`; `ROADMAP.md` §4 is the default coordination.
- README: token figures replaced with values measured on the production projects; unmeasured claims removed.

### Agent rules
- New `[R-ONLY]` (isolation and skip lifecycle) and `[R-COUNT]` (one canonical count).
- Renamed, same meaning: `[R-PLAN]`, `[R-CAUSE]`, `[R-COMMENT]`, `[R-TOUCHED]`, `[R-ARCH]`, `[F-CREATE]`, `[F-FAIL]` (old names under Breaking changes). Accept `[R-COMENT]` in legacy projects.

## [1.0.0] — 2026-12-10

### Added
- Initial pt-BR templates (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`), the hot/cold pattern, the docs lint and the `inicia-contexto-projeto`, `atualiza-context` and `pre-commit` skills.
- History file renamed from `HISTORICO.md` to `LOGS.md`.
- First commit on 2026-11-06; tag `v1.0.0` marks the last pt-BR state (commit `7354ff4`).

### Agent rules
- First rules (the names translated in 2.0.0 are given in English): `[R-CHECK]`, `[R-DOC]`, `[R-GOV]`, `[R-EVID]`, `[R-CRIT]`, `[R-PLAN]`, `[R-DELTA]`, `[R-CAUSE]`, `[R-ISSUE]`, `[R-COMMIT]`, `[R-COMMENT]`, `[R-INCR]`, `[R-TOUCHED]`, `[R-DIAG]`, `[R-RUN]`, `[R-MULTI]`, `[R-SYNC]`, `[R-REPORT]`, `[R-SKILL]`, `[R-TOOLS]`, `[R-ERR]`.
- Writing standards and system knowledge: `[R-POM]`, `[R-MOCK]`, `[R-SCHEMA]`, `[R-SEL]`, `[R-AFP]`, `[R-ARCH]`, `[R-UI]`, `[R-DOM]`. Flows: `[F-CREATE]`, `[F-FAIL]`.
