const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const GUARDS = path.join(__dirname, '..', 'templates', 'guards');

/** Decision of the hook for a shell command: 'ask', or null when the call goes on as usual. */
function decision(command, tool = 'Bash', cwd = undefined) {
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command }, cwd });
  const r = spawnSync(process.execPath, [path.join(GUARDS, 'ask-destructive.js')], { input, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : null;
}

test('ask-destructive asks before commands that lose work or data', () => {
  for (const c of [
    'git reset --hard origin/main',
    'cd app && git -C ../db reset --hard',
    'git clean -fd',
    'git push --force-with-lease origin main',
    'git push -f',
    'git push origin +main',
    'git push origin --delete feat/x',
    'git checkout -- src/a.js',
    'git checkout .',
    'git restore src/a.js',
    'git stash drop',
    'git branch -D feat/x',
    'rm -rf src',
    'rm -r -f node_modules ../data',
    'psql -c "DROP TABLE users"',
    'psql -c "truncate table users"',
    'psql -c "DELETE FROM users;"',
    'npx supabase db reset --linked',
    'terraform destroy',
    'docker compose down -v',
  ]) assert.strictEqual(decision(c), 'ask', c);
  assert.strictEqual(decision('Remove-Item -Recurse -Force C:\\data', 'PowerShell'), 'ask');
});

test('ask-destructive leaves everyday commands alone', () => {
  for (const c of [
    'git status --short',
    'git reset HEAD~1',
    'git clean -nd',
    'git push -u origin feat/force-field',
    'git checkout -b feat/x',
    'git restore --staged a.js',
    'git stash',
    'git branch -d feat/x',
    'rm notes.tmp',
    'rm -rf node_modules dist ./coverage',
    'psql -c "DELETE FROM users WHERE id = 1"',
    'docker compose down',
    'npm test',
  ]) assert.strictEqual(decision(c), null, c);
});

test('ask-destructive lets the agent delete temporary folders and throwaway files', () => {
  const tmp = path.join(os.tmpdir(), 'acf-x').replace(/\\/g, '/');
  for (const c of [
    `rm -rf "${tmp}"`,
    `rm -rf ${tmp}/* 2>/dev/null`,
    'rm -rf /tmp/work',
    `S="${tmp}"; mkdir -p "$S"; rm -rf "$S/ci" "\${S:?}"/*`,
    'W=$(mktemp -d)\necho hi > "$W/a"\nrm -r "$W"',
    'rm -rf "$TEMP/fx"',
    `cd "${tmp}/a" && rm -rf ../ws`,
    'rm -rf node_modules 2>&1',
    'rm -rf target/allure-results .features-gen',
    'rm -rf .superpowers/sdd/plan-1',
    'rm -rf cypress/screenshots/zz-measure.cy.js',
    'git rm -r -q --cached docs/words',
  ]) assert.strictEqual(decision(c), null, c);
  assert.strictEqual(decision('rm -rf ws', 'Bash', tmp), null);
  assert.strictEqual(decision('Remove-Item -Recurse -Force "$env:TEMP\\fx" -ErrorAction SilentlyContinue', 'PowerShell'), null);
  assert.strictEqual(decision(`$d = "${tmp}"\nRemove-Item $d -Recurse -Force`, 'PowerShell'), null);
});

test('ask-destructive still asks when a delete can reach outside the temporary folder', () => {
  const tmp = path.join(os.tmpdir(), 'acf-x').replace(/\\/g, '/');
  for (const c of [
    'rm -rf /tmp',
    'rm -rf /tmp/*',
    'rm -rf /tmp/a/../../home',
    'rm -rf /tmp/a/{b,../../../home}',
    'rm -rf "$UNKNOWN"',
    'rm -rf "$UNKNOWN/tmp/x"',
    'D=/tmp/a; D=src; rm -rf "$D"',
    'D=/tmp/a; for D in src lib; do rm -rf "$D"; done',
    'D=$(pwd); rm -rf "$D"',
    `(cd ${tmp}); rm -rf src`,
    `cd ${tmp}; rm -rf src`,
    `cd ${tmp} && cd - && rm -rf src`,
    `cd ${tmp} && rm -rf ~/x`,
    `rm -rf ${tmp} src`,
    'bash -c "rm -rf src"',
    'find . -name x | xargs rm -rf',
    'git rm -rf src',
    'rm -rf .superpowers/../src',
  ]) assert.strictEqual(decision(c, 'Bash', '/work/repo'), 'ask', c);
  assert.strictEqual(decision('Get-ChildItem src | Remove-Item -Recurse', 'PowerShell'), 'ask');
});

test('ask-destructive ignores text that only mentions a command', () => {
  for (const c of [
    "cat > README.md <<'EOF'\nasks before `git reset --hard` or rm -rf src\nEOF",
    "git commit -m 'docs: explain git reset --hard && rm -rf src'",
    'git commit -m "$(cat <<\'EOF\'\nfix: supabase db reset --linked; it\'s safer\n\nrm -rf src\nEOF\n)"',
    'grep -rn "DROP TABLE users" migrations | head',
    "echo 'git push --force'",
    'gh pr create --title "x" --body "asks before git push --force"',
    'python - <<\'EOF\'\n"""Truncate every table after each test."""\nEOF',
  ]) assert.strictEqual(decision(c), null, c);
  assert.strictEqual(decision("git commit -m @'\nit's git reset --hard\n'@", 'PowerShell'), null);
});

test('ask-destructive still asks when the text is run', () => {
  for (const c of [
    "echo 'rm -rf src' | bash",
    'echo "$(git reset --hard)"',
    "cat <<'EOF' | psql\nDROP TABLE users;\nEOF",
    "psql <<'EOF'\nDROP TABLE users;\nEOF",
    'cat <<EOF\n$(git reset --hard)\nEOF',
    "cat > a.md <<'EOF'\ntext\nEOF\ngit reset --hard",
    "git commit -m 'x' && git reset --hard",
    "echo it\\'s && git reset --hard && echo it\\'s",
  ]) assert.strictEqual(decision(c), 'ask', c);
});

test('ask-destructive tells a local database from a remote one, and reads multi-line SQL', () => {
  assert.strictEqual(decision('npx supabase db reset < /dev/null 2>&1'), null);
  assert.strictEqual(decision('supabase db reset --local'), null);
  assert.strictEqual(decision('supabase db reset --db-url "$URL"'), 'ask');
  assert.strictEqual(decision('npx prisma migrate reset'), 'ask');
  assert.strictEqual(decision("psql <<'EOF'\ndelete from daily_words\n where day < now();\nEOF"), null);
  assert.strictEqual(decision("psql <<'EOF'\ndelete from daily_words;\nselect 1 where true;\nEOF"), 'ask');
  assert.strictEqual(decision('psql -c "truncate users, games cascade"'), 'ask');
});

test('ask-destructive ignores input that is not a shell command', () => {
  const r = spawnSync(process.execPath, [path.join(GUARDS, 'ask-destructive.js')], { input: 'not json', encoding: 'utf8' });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, '');
});

/** Repository with one committed test file; returns helpers to change it and run the check. */
function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-guard-'));
  const git = (...a) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, r.stderr);
  };
  const write = (f, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  };
  git('init', '-q', '-b', 'main');
  write('tests/sum.test.js', "test('sum', () => {\n  expect(sum(1, 2)).toBe(3);\n});\n");
  write('src/sum.js', 'exports.sum = (a, b) => a + b;\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  const check = (args = ['HEAD'], env = {}) => {
    const r = spawnSync(process.execPath, [path.join(GUARDS, 'check-tests.js'), ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', ...env } });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  return { dir, git, write, check };
}

test('check-tests lists a changed assertion, and fails only with --strict', () => {
  const r = repo();
  r.write('tests/sum.test.js', "test('sum', () => {\n  expect(sum(1, 2)).toBe(4);\n});\n");
  const res = r.check();
  assert.strictEqual(res.code, 0, res.out);
  assert.match(res.out, /tests\/sum\.test\.js — 1 existing line\(s\) changed or removed/);
  assert.strictEqual(r.check(['HEAD', '--strict']).code, 1);
});

test('check-tests lists a deleted test file and a new skip mark', () => {
  const r = repo();
  fs.rmSync(path.join(r.dir, 'tests/sum.test.js'));
  assert.match(r.check().out, /tests\/sum\.test\.js — test file deleted/);
  r.git('checkout', '--', '.');
  r.write('tests/sum.test.js', "test('sum', () => {\n  expect(sum(1, 2)).toBe(3);\n});\ntest.skip('later', () => {});\n");
  assert.match(r.check().out, /tests\/sum\.test\.js — 1 skip mark\(s\) added/);
});

test('check-tests accepts new tests, product code and a pure rename', () => {
  const r = repo();
  r.write('tests/sum.test.js', "test('sum', () => {\n  expect(sum(1, 2)).toBe(3);\n});\ntest('zero', () => {});\n");
  r.write('src/sum.js', 'exports.sum = (a, b) => b + a;\n');
  assert.match(r.check().out, /no existing test changed/);
  r.git('checkout', '--', '.');
  r.git('mv', 'tests/sum.test.js', 'tests/add.test.js');
  assert.match(r.check().out, /no existing test changed/);
});

test('check-tests compares a branch with its merge base and annotates on GitHub Actions', () => {
  const r = repo();
  r.git('switch', '-qc', 'feat');
  r.write('tests/sum.test.js', "test('sum', () => {});\n");
  r.git('commit', '-qam', 'loosen');
  const res = r.check(['main'], { GITHUB_ACTIONS: 'true' });
  assert.match(res.out, /^::warning file=tests\/sum\.test\.js::/m);
});

test('check-tests reports an unknown base instead of passing', () => {
  const res = repo().check(['no-such-ref']);
  assert.strictEqual(res.code, 2);
  assert.match(res.out, /base "no-such-ref" not found/);
});

/** Branch `feat` with one commit per message on top of `main`; runs check-commits against main. */
function commits(messages, env = {}, ...flags) {
  const r = repo();
  r.git('switch', '-qc', 'feat');
  for (const m of messages) r.git('commit', '-q', '--allow-empty', '-m', m);
  const res = spawnSync(process.execPath, [path.join(GUARDS, 'check-commits.js'), 'main', ...flags], { cwd: r.dir, encoding: 'utf8', env: { ...process.env, PR_TITLE: '', PR_BODY: '', ...env } });
  return { code: res.status, out: res.stdout + res.stderr };
}

test('check-commits accepts Conventional Commits', () => {
  const r = commits(['feat(api): add transfers', 'fix!: drop the old field', 'docs(agents): adopt ACF v2.8.0\n\n- body', 'Revert "feat: x"'], { PR_TITLE: 'feat: transfers' });
  assert.strictEqual(r.code, 0, r.out);
});

test('check-commits fails on a header that is not conventional, in a commit or in the PR title', () => {
  const r = commits(['update stuff', 'Feat: capital type', 'feat: ok'], { PR_TITLE: 'My changes' });
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /"update stuff"/);
  assert.match(r.out, /"Feat: capital type"/);
  assert.match(r.out, /PR title.*"My changes"/);
  assert.doesNotMatch(r.out, /"feat: ok"/);
});

test('check-commits fails on an AI attribution, unless the project allows it', () => {
  const messages = ['feat: a\n\nCo-Authored-By: Claude <noreply@anthropic.com>', 'docs: b\n\nClaude-Session: https://claude.ai/code/x', 'docs: explain how Claude reads the files'];
  const r = commits(messages, { PR_BODY: 'text\n\nGenerated with [Claude Code](https://claude.com)' });
  assert.strictEqual(r.code, 1);
  assert.strictEqual(r.out.match(/AI attribution/g).length, 3, r.out);
  assert.strictEqual(commits(messages, {}, '--allow-attribution').code, 0);
});

test('check-commits reports an unknown base instead of passing', () => {
  const res = spawnSync(process.execPath, [path.join(GUARDS, 'check-commits.js'), 'no-such-ref'], { cwd: repo().dir, encoding: 'utf8' });
  assert.strictEqual(res.status, 2);
});

// ---------- v2.9.0: forms that got past the hook, and prompts that were not needed ----------

test('ask-destructive reads quoted option values, line continuations and a single &', () => {
  for (const c of [
    'git -C "C:/My Projects/x" reset --hard',
    "git -C '/a b/x' push --force",
    'git --git-dir="/a b/.git" reset --hard',
    'git.exe reset --hard',
    'git push \\\n  --force origin main',
    'git reset \\\r\n  --hard',
    'rm \\\n -rf src',
    'git stash & rm -rf src',
  ]) assert.strictEqual(decision(c), 'ask', c);
  assert.strictEqual(decision('git push `\n --force origin main', 'PowerShell'), 'ask');
  for (const c of ['npm test > out.log 2>&1', 'git -C "/a b" commit -m "never git reset --hard"', 'npm run dev & npm test']) {
    assert.strictEqual(decision(c), null, c);
  }
});

test('a comment ending in a backslash does not hide the next command', () => {
  assert.strictEqual(decision('# clean \\\nrm -rf src'), 'ask');
});

test('ask-destructive knows the other spellings of the operations it covers', () => {
  for (const c of [
    'git push origin :feat/x',
    'git checkout -f main',
    'git switch -f main',
    'git switch --discard-changes main',
    'git branch --delete --force x',
    'git branch -d -f x',
    'git worktree remove --force ../wt',
    'cmd /c rd /s /q src',
    'find src -delete',
    'mysql -e "DELETE FROM \\`users\\`"',
  ]) assert.strictEqual(decision(c), 'ask', c);
  for (const c of ['ri src -Recurse', 'del src -Recurse -Force', 'rd src -r', 'rmdir src -Recurse', 'rm -rf src']) {
    assert.strictEqual(decision(c, 'PowerShell'), 'ask', c);
  }
  for (const c of ['git push origin HEAD:main', 'git switch main', 'git branch --delete x', 'git worktree remove ../wt',
    'find . -name "*.tmp" -delete', 'find node_modules -delete', 'find logs -type d -empty -delete', 'rmdir empty']) assert.strictEqual(decision(c), null, c);
});

test('a PowerShell delete of one file is not a recursive delete', () => {
  for (const c of ['Remove-Item notes.txt -Force', 'rm notes.txt -Force', 'Remove-Item notes.txt -Confirm:$false', 'del notes.txt']) {
    assert.strictEqual(decision(c, 'PowerShell'), null, c);
  }
});

test('check-commits does not take a person for an AI', () => {
  const r = commits(['feat: a\n\nCo-Authored-By: Claudemir Souza <c@example.com>']);
  assert.strictEqual(r.code, 0, r.out);
});

// --- v2.11.0: gaps found by the audit, and the context warning ---

test('check-tests lists an isolation mark and a bare return added to an existing test', () => {
  const project = repo();
  project.write('tests/sum.test.js', "test('sum', () => {\n  return;\n  expect(sum(1, 2)).toBe(3);\n});\ntest.only('b', () => {});\n");
  const r = project.check(['HEAD', '--strict']);
  assert.strictEqual(r.code, 1, r.out);
  assert.match(r.out, /1 isolation mark\(s\) added/);
  assert.match(r.out, /1 bare return\(s\) added/);
});

test('check-tests sees Kotlin test source sets, and ignores a change in comments only', () => {
  const r = repo();
  r.write('shared/src/commonTest/kotlin/Fakes.kt', 'val a = 1\n');
  r.write('tests/b.spec.js', "// old path\ntest('b', () => {});\n");
  r.git('add', '.');
  r.git('commit', '-qm', 'more');
  r.write('tests/b.spec.js', "// new path\ntest('b', () => {});\n");
  assert.match(r.check().out, /no existing test changed/);
  r.write('shared/src/commonTest/kotlin/Fakes.kt', 'val a = 2\n');
  assert.match(r.check().out, /commonTest\/kotlin\/Fakes\.kt — 1 existing line/);
});

test('ask-destructive asks before git checkout of a file that exists, with no `--`', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-co-'));
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'src', 'app.js'), '1');
  for (const c of ['git checkout src/app.js', 'git checkout main src/app.js', 'cd src && git checkout app.js']) assert.strictEqual(decision(c, 'Bash', dir), 'ask', c);
  for (const c of ['git checkout main', 'git checkout feat/x', 'git checkout src/gone.js', 'git checkout -b src', 'git checkout --theirs src/app.js']) assert.strictEqual(decision(c, 'Bash', dir), null, c);
});

test('ask-destructive knows more commands that lose data, and leaves their harmless forms alone', () => {
  for (const c of [
    'npx rimraf src',
    'rimraf dist src',
    'gh api -X DELETE repos/o/r',
    'gh api --method DELETE repos/o/r',
    'docker system prune -af --volumes',
    'supabase projects delete abc',
    'robocopy a b /MIR',
    'rsync -a --delete a/ b/',
    'git update-ref -d refs/heads/x',
    'git reflog expire --expire=now --all',
  ]) assert.strictEqual(decision(c, 'Bash', 'C:/Projects/x'), 'ask', c);
  for (const c of [
    'npx rimraf dist coverage',
    'npm i -D rimraf cross-env',
    'gh api repos/o/r',
    'docker system prune -f',
    'robocopy a b /E',
    'rsync -an --delete a/ b/',
    'rsync -a a/ b/',
    'git reflog',
  ]) assert.strictEqual(decision(c, 'Bash', 'C:/Projects/x'), null, c);
});

let session = 0;
/** Runs the hook on a transcript made of `entries`; returns the message shown to the operator, or null. */
function contextWarning(entries, id = `acf-test-${process.pid}-${session++}`) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'acf-ctx-')), 't.jsonl');
  fs.writeFileSync(file, entries.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('\n') + '\n');
  const r = spawnSync(process.execPath, [path.join(GUARDS, 'warn-context.js')], { input: JSON.stringify({ session_id: id, transcript_path: file }), encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  if (!r.stdout) return null;
  const out = JSON.parse(r.stdout);
  assert.deepStrictEqual(Object.keys(out), ['systemMessage'], 'only the operator sees it: no tokens for the model');
  return out.systemMessage;
}
const reply = (tokens, more = {}) => ({ type: 'assistant', message: { usage: { input_tokens: 2, cache_read_input_tokens: tokens - 1002, cache_creation_input_tokens: 0, output_tokens: 1000 } }, ...more });

test('warn-context warns from 200k tokens on, once per step', () => {
  assert.strictEqual(contextWarning([reply(199000)]), null);
  const id = `acf-test-${process.pid}-steps`;
  assert.match(contextWarning([reply(210000)], id), /210k/);
  assert.strictEqual(contextWarning([reply(290000)], id), null, 'same step');
  assert.match(contextWarning([reply(305000)], id), /305k/);
  assert.strictEqual(contextWarning([reply(50000)], id), null, 'after a compaction');
  assert.match(contextWarning([reply(220000)], id), /220k/, 'grew again');
});

test('warn-context reads the last reply of the main session only, and never fails', () => {
  assert.strictEqual(contextWarning([reply(50000), reply(400000, { isSidechain: true })]), null, 'subagent');
  assert.strictEqual(contextWarning([reply(400000), { type: 'system', subtype: 'compact_boundary' }]), null, 'compacted, no reply yet');
  assert.match(contextWarning([reply(250000), 'not json', { type: 'user', message: { content: 'x' } }]), /250k/);
  for (const input of ['', '{}', '{"session_id":"x","transcript_path":"C:/none.jsonl"}']) {
    const r = spawnSync(process.execPath, [path.join(GUARDS, 'warn-context.js')], { input, encoding: 'utf8' });
    assert.strictEqual(r.status, 0);
    assert.strictEqual(r.stdout, '');
  }
});
