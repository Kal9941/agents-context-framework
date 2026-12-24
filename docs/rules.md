# The rules, one by one

[← README](../README.md)

A summary of the always-check lists in [`templates/AGENTS.md`](../templates/AGENTS.md), which has the full wording. Every project gets the first group, plus its profile: **QA** for test suites, **DEV** for code that ships.

<details>
<summary><b>Every project (§0): 32 rules</b></summary>

| Rule | What it asks | What it prevents |
| :--- | :--- | :--- |
| `[R-START]` | Every session starts by loading the project memory. | Work begins without knowing the rules in force. |
| `[R-SKILL]` | Project specifics live in one section the generic skills read. | Skills hard-coded for one repository. |
| `[R-SKILL-MANUAL]` | `update-context` and `pre-commit` run only when the operator asks. | Closing steps nobody requested. |
| `[R-ASK]` | Decisions go through the question tool, with a recommended option. | A question lost in the middle of a reply. |
| `[R-READ]` | Read an issue with all its comments and linked PRs. | Missing a decision made in a comment. |
| `[R-ISSUE]` | The issue number comes from the operator, never inferred. | Work logged on the wrong issue. |
| `[R-EVID]` | Log, error or real code before writing code. | Guessing. |
| `[R-CRIT]` | Assess the operator's suggestion before implementing it. | Agreeing by default. |
| `[R-PLAN]` | Architecture changes need an approved plan. | A redesign discovered in the diff. |
| `[R-STACK]` | In a project with no code, the operator chooses the language, the main framework and the test tool. | A stack nobody asked for. |
| `[R-ONLY]` | Isolation and temporary skip marks are never committed. | CI running one test and showing green. |
| `[R-COUNT]` | One canonical number: one per test case of every type, never per browser or device. Each line that states it has an invisible `<!-- R-COUNT -->` anchor, and the lint compares them all. | Inflated or conflicting counts, and a copy of the number that nobody updates. |
| `[R-RESULT]` | A run is reported as command + passed / failed / skipped / flaky / not run. | "All green" when nothing ran. |
| `[R-TESTGUARD]` | An existing test changes only for a stated reason. Backed by [`check-tests.js`](../templates/guards/check-tests.js). | Tests bent until they pass. |
| `[R-DESTRUCT]` | Destructive operations need an OK for that exact target, unless nothing is lost (temporary folders, build output, a local database rebuilt from migrations). Backed by [`ask-destructive.js`](../templates/guards/ask-destructive.js). | Lost work or data. |
| `[R-REUSE]` | Search for an existing function, page object or step before creating one. | Duplicated code. |
| `[R-DEPS]` | Confirm a new dependency in the official registry, pin it, name it. | Invented, malicious or needless packages. |
| `[R-SUBMODEL]` | A subagent runs on the session's model, unless the operator asks for another. Backed by a [Claude Code setting](setup.md#4-install-the-guards-optional-recommended). | A more expensive model used without anyone choosing it. |
| `[R-DIAG]` | 2 attempts on the same cause or 3 fixes on the same target, then stop and ask. | Endless blind retries. |
| `[R-CAUSE]` | Separate a real bug from a test or environment error. | "Fixing" the wrong side. |
| `[R-REPORT]` | A failure is reported with category, evidence, ranked causes, action and impact. | "It seems that…". |
| `[R-QUEUE]` | Requests between repositories have a status, an `Ack` and an archive. | Requests that stay open forever. |
| `[R-REQOUT]` | Need something from another repository? Open a request there. | Local workarounds. |
| `[R-BACKLOG]` | A delivered or obsolete item leaves the backlog in the same turn. | A roadmap that lists finished work. |
| `[R-FRESH]` | No fact outlives its source. Enforced by the linter. | Stale status, versions and session rows. |
| `[R-CHECKLIST]` | Status is answered from the files, never from the conversation. | Outdated answers. |
| `[R-SYNC]` | Documentation changes in the same turn as the code. | Docs that drift. |
| `[R-TOUCHED]` | Every turn ends with the list of what changed. | Silent edits. |
| `[R-COMMENT]` | One language for code, comments and docs. | Mixed languages. |
| `[R-COMMIT]` | Conventional Commits, with the project's attribution policy. | Unreadable history. |
| `[R-COMMITOK]` | Commit and push only with express approval. | Unreviewed commits. |
| `[R-PRIVATE]` | No secret, personal data or dump is tracked or staged. | Leaks. |

</details>

<details>
<summary><b>QA profile (§0.2): 15 rules</b></summary>

| Rule | What it asks | What it prevents |
| :--- | :--- | :--- |
| `[R-REAL]` | The real system gives selectors, shape and timing; the expected result comes from the requirement. | Tests that protect a bug. |
| `[R-SEL]` | Follow the declared selector hierarchy; a replaced locator must be the same element. | Brittle tests, and "healed" ones clicking the wrong button. |
| `[R-AFP]` | Check the effect the user cares about, and see the assertion fail once. | Tests that cannot fail. |
| `[R-FLAKY]` | A pass on retry is flaky, not passed; find the cause. | Retries hiding product defects. |
| `[R-SCOPE]` | Run only what the task touches, plus the dependents of a shared file. | Hours of needless regression, or silent breakage. |
| `[R-TRIAGE]` | Tests to write are approved first, each with the risk it covers. | Volume without value. |
| `[R-LOCK]` | One test awaiting validation blocks the next. | A pile of unvalidated tests. |
| `[R-SCRATCH]` | Throwaway diagnostics stay out of the suite and are deleted. | Debug files in the repository. |
| `[R-TIMELESS]` | A test creates its data, runs in any order and resets shared state first. | Order dependence and expired records. |
| `[R-DATA]` | Names, users and values come from shared modules. | Literals scattered through the steps. |
| `[R-ARTIFACT]` | Test only an identified build. | Results nobody can trace to a version. |
| `[R-FINDING]` | A defect is recorded with evidence; its test keeps asserting the required behavior. | Defects normalized by a green test. |
| `[R-COVERAGE]` | Every feature has a test or a dated gap. | Unknown holes. |
| `[R-TEST-ID]` | Cite a test as file › suite › title. | Ambiguous references. |
| `[R-WHO]` | List the tests touched, active marks and leftovers. | Residue left behind. |

</details>

<details>
<summary><b>DEV profile (§0.3): 12 rules</b></summary>

| Rule | What it asks | What it prevents |
| :--- | :--- | :--- |
| `[R-TDD]` | A fix carries a test seen failing first; a feature covers its criteria, an error path and the denied path. | Regressions and ritual testing. |
| `[R-ERRPATH]` | Never swallow an error or return a silent default. | Failures that look like success. |
| `[R-GATES]` | Checks are green on the final diff, the same ones CI runs. | "Done" without proof. |
| `[R-CONTRACT]` | A contract change is recorded and announced to its consumers. | Broken integrations. |
| `[R-SEC]` | No secrets in the repository; the client is untrusted. | Leaks and missing validation. |
| `[R-TESTID]` | UI elements used by automation keep a stable id. | Suites broken by a rename. |
| `[R-REALENV]` | Validate flows in the real development environment. | Works only against the mock. |
| `[R-ENV]` | Shared environment after local gates; production only on request; applied migrations are never edited. | Accidental production changes. |
| `[R-VERSION]` | Whatever ships bumps the version. | Two builds with the same number. |
| `[R-UISTD]` | Reuse the design-system components. | One-off styles. |
| `[R-QACHECK]` | Do not deploy over a running test session. | False failures. |
| `[R-HANDOFF]` | A change that needs live validation goes with a build and a test request. | Changes nobody tests. |

</details>

The sources behind the v2.6.0 rules (studies, vendor documentation, user reports) are linked in the [CHANGELOG](../CHANGELOG.md).
