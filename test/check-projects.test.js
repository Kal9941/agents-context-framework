const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const TEMPLATES = path.join(ROOT, 'templates');

/** A folder with one ACF project (filled-in templates, current linter and skills), one repository without ACF. */
function workspace() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-projects-'));
  const agents = path.join(base, 'good', '.agents');
  fs.cpSync(TEMPLATES, agents, { recursive: true });
  for (const f of ['AGENTS.md', 'PROJECT_CONTEXT.md', 'ROADMAP.md', 'LOGS.md']) {
    const p = path.join(agents, f);
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\{\{[A-Z][A-Z0-9_]*\}\}/g, 'X'));
  }
  fs.mkdirSync(path.join(base, 'plain'));
  return { base, agents };
}
function check(base) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-projects.js'), base], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

test('up-to-date project passes; repository without .agents is only listed', () => {
  const r = check(workspace().base);
  assert.strictEqual(r.code, 0, r.out);
  assert.match(r.out, /✅ good/);
  assert.match(r.out, /without ACF: plain/);
});

test('outdated linter and skill copies are reported, CRLF differences are not', () => {
  const { base, agents } = workspace();
  const skill = path.join(agents, 'skills', 'pre-commit', 'SKILL.md');
  fs.writeFileSync(skill, fs.readFileSync(skill, 'utf8').replace(/\r?\n/g, '\r\n'));
  fs.appendFileSync(path.join(agents, 'lint-agents.js'), '\n// old\n');
  fs.appendFileSync(path.join(agents, 'skills', 'update-context', 'SKILL.md'), '\nold\n');
  const r = check(base);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /❌ good/);
  assert.match(r.out, /lint-agents\.js differs from the template/);
  assert.match(r.out, /skill update-context differs from the template/);
  assert.doesNotMatch(r.out, /pre-commit/);
});

test('an outdated guard is reported, a missing one is not (optional)', () => {
  const { base, agents } = workspace();
  fs.rmSync(path.join(agents, 'guards', 'check-tests.js'));
  assert.strictEqual(check(base).code, 0);
  fs.appendFileSync(path.join(agents, 'guards', 'ask-destructive.js'), '\n// old\n');
  const r = check(base);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /guard ask-destructive\.js differs from the template/);
  assert.doesNotMatch(r.out, /check-tests/);
});

test('a linter in scripts/ is found; a missing one is reported', () => {
  const { base, agents } = workspace();
  const old = path.join(agents, 'lint-agents.js');
  fs.mkdirSync(path.join(base, 'good', 'scripts'));
  fs.renameSync(old, path.join(base, 'good', 'scripts', 'lint-agents.js'));
  assert.strictEqual(check(base).code, 0);
  fs.rmSync(path.join(base, 'good', 'scripts'), { recursive: true });
  const r = check(base);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /no lint-agents\.js/);
});

test('problems found by the current linter are reported', () => {
  const { base, agents } = workspace();
  fs.appendFileSync(path.join(agents, 'LOGS.md'), '\n' + 'x'.repeat(601) + '\n');
  const r = check(base);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /line with 601 characters/);
});

test('a linter that crashes on a project, or a skill without SKILL.md, is a problem, not a pass or a crash', () => {
  const { base, agents } = workspace();
  fs.mkdirSync(path.join(agents, 'folder.md'));
  fs.rmSync(path.join(agents, 'skills', 'pre-commit', 'SKILL.md'));
  const r = check(base);
  assert.strictEqual(r.code, 1, r.out);
  assert.match(r.out, /❌ good/);
  assert.match(r.out, /linter crashed/);
  assert.match(r.out, /skill pre-commit differs/);
});

test('a dangling link next to the projects is skipped', () => {
  const { base } = workspace();
  fs.symlinkSync(path.join(base, 'gone'), path.join(base, 'link'), 'junction');
  const r = check(base);
  assert.strictEqual(r.code, 0, r.out);
});
