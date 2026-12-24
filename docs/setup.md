# Setup guide

[← README](../README.md)

## 1. Copy the templates into your project
From the folder of your project, with this repository cloned next to it:
```bash
cp -r ../agents-context-framework/templates .agents
```
Copy `.agents/root/AGENTS.md` to the root of the project (`[ -e AGENTS.md ] || cp .agents/root/AGENTS.md .`): it only points to `.agents/`, for the tools that read a root `AGENTS.md` on their own. If the project already has one, or a `CLAUDE.md`, add those lines to it. Then delete `.agents/root/`.

Then replace every `{{PLACEHOLDER}}` with your project's values (the linter fails while any remain), except `{{MERGE_POLICY}}` and, in a project with no code, `{{STACK}}` and those that depend on it (run commands, isolation marks, gates, directory tree): the first `/init-project-context` asks you for them. In `AGENTS.md`, pick the profile: keep the `<!-- QA -->` blocks (§0.2 `[R-CHECK-QA]` and §3.3–§3.6) for a test suite, the `<!-- DEV -->` blocks (§0.3 `[R-CHECK-DEV]` and §3.7) for code that ships, or both. §0 itself applies to every project.

## 2. Register the skills with your agent
The session skills live in `.agents/skills/`, but each tool loads skills from its own folder. For Claude Code:
```bash
mkdir -p .claude/skills && cp -r .agents/skills/* .claude/skills/
```
For other agents, point their rules/commands mechanism to the same `SKILL.md` files. Keep `.agents/skills/` as the source of truth and re-copy after editing. Skills installed for the user (`~/.claude/skills`) are updated with `npm run sync:projects -- --global --write`, in this repository.

## 3. Add the memory linter
Add the governance script to your `package.json` to enforce memory rules on pre-commit or CI:
```json
{
  "scripts": {
    "docs:lint": "node .agents/lint-agents.js"
  }
}
```

The linter validates:
- The four files exist, each with one `<!-- end-hot -->` marker (except `LOGS.md`).
- Every numbered cold section of `AGENTS.md` and `PROJECT_CONTEXT.md` has a row in the Reading Map, and every row points to a section that exists.
- Hot Zone size ceilings per file, counting `[HOT]` sections below the marker (preventing context bloating).
- Maximum single-line character length, 1,000 by default (preventing streaming truncation).
- Unique section numbering (so `Grep '^### 3.3'` always lands on one section).
- No leftover `{{PLACEHOLDER}}` values.
- No drift (`[R-FRESH]`): version header, `ROADMAP.md` older than `LOGS.md`, session rows already committed, missing anchors, no CI step running the lint.
- One test count (`[R-COUNT]`): the Total row of `PROJECT_CONTEXT.md` §1, `ROADMAP.md` §1, the README and every other line with a `<!-- R-COUNT -->` anchor say the same number.

## 4. Install the guards (optional, recommended)
- **Destructive commands** (`[R-DESTRUCT]`), Claude Code, in `.claude/settings.json`. The agent stops and asks before `git reset --hard`, force-push, `rm -r`, `DROP TABLE` and similar, but not for temporary folders, build output, a local `supabase db reset` or text that only mentions a command:
  ```json
  {
    "hooks": {
      "PreToolUse": [
        {
          "matcher": "Bash|PowerShell",
          "hooks": [
            { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.agents/guards/ask-destructive.js"] }
          ]
        }
      ]
    }
  }
  ```
  It matches known patterns and is not a sandbox: keep production credentials away from the agent and backups tested.
- **Long sessions**, Claude Code, in the same `hooks` object. The operator, not the model, gets a message when the context passes 200k tokens and at every 100k after that, because every answer reads all of it again:
  ```json
  "UserPromptSubmit": [
    { "hooks": [ { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.agents/guards/warn-context.js"] } ] }
  ]
  ```
- **Subagent model** (`[R-SUBMODEL]`), Claude Code 2.1.257 or later, in `.claude/settings.json`, or in `~/.claude/settings.json` for all your projects. `/init-project-context` adds it to the project when it is missing:
  ```json
  {
    "env": {
      "CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1"
    }
  }
  ```
  Subagents then run on the session's model, and the agent cannot pick another one, cheaper ones included: in an Opus session, work it would have sent to Sonnet or Haiku runs on Opus. It also overrides the `model` of your own agents and a model you ask for: to use one, remove the setting and write in `AGENTS.md` §6.1 that it stays out, or the skill adds it back. One exception: in a Fable session, the built-in Explore subagent may run on Opus. Leave `CLAUDE_CODE_SUBAGENT_MODEL` unset, or every subagent runs on the model it names. Details in the [Claude Code documentation](https://code.claude.com/docs/en/sub-agents#run-every-subagent-on-one-model).
- **Commit messages** (`[R-COMMIT]`), CI on pull requests with full history: `node .agents/guards/check-commits.js origin/<target branch>`, with `PR_TITLE` and `PR_BODY` in the environment ([example](../.github/workflows/ci.yml)). It fails on a header that is not a Conventional Commit and on an AI attribution (`--allow-attribution` accepts it).
- **Existing tests** (`[R-TESTGUARD]`), any CI, on pull requests with full history (`fetch-depth: 0`): `node .agents/guards/check-tests.js origin/<target branch>`. It warns; add `--strict` to fail. The docs lint warns about a guard that is installed and never called.

## 5. Choose the stack and the merge policy
In a project with no code, the first `/init-project-context` asks for the language, the main framework and the test tool, and records them in `PROJECT_CONTEXT.md` §2 before any code is written. In a project with code, it reads them from the files.

It also asks how pull requests are merged and records the answer in `AGENTS.md` §6.3; it never asks again. To change it later, edit the line.

| `**Merge policy:**` | Who merges |
| :--- | :--- |
| `auto-on-green` | The agent, once CI is green and nothing is pending. A PR with no CI check waits for the operator. |
| `manual` | Always the operator. |
| your own rule | As written, in one sentence. |

## 6. Track the template version
`AGENTS.md` records the template version it came from (`ACF template: vX.Y.Z`). Before upgrading a project, read the entries above that version in [CHANGELOG.md](../CHANGELOG.md); major versions list their breaking changes and upgrade path. The linter fails while the header and its own version differ.

With several projects next to each other, `npm run check:projects` in this repository lists the ones whose linter, skills or memory are behind (read-only; `-- <folder>` for another folder), and also the outdated skills in `~/.claude/skills` and the test counts another README publishes. `npm run sync:projects` shows which copies it would update and `-- --write` updates them; it never commits and never touches the memory files.
