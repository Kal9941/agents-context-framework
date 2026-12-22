const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const GUARDS = path.join(__dirname, '..', 'templates', 'guards');

/** Decision of the hook for a shell command: 'ask', or null when the call goes on as usual. */
function decision(command, tool = 'Bash') {
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command } });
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
