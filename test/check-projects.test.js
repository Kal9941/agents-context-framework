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
function check(base, config = path.join(base, 'no-config')) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-projects.js'), base], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config } });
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

// --- Published counts, global skills and sync (v2.11.0) ---

function sync(base, ...args) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'sync-projects.js'), `--base=${base}`, ...args], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: path.join(base, 'config') } });
  return { code: r.status, out: r.stdout + r.stderr };
}
const age = (file) => fs.appendFileSync(file, '\nold\n');

test('a count published in the README of another repository must match the project', () => {
  const { base, agents } = workspace();
  const context = path.join(agents, 'PROJECT_CONTEXT.md');
  fs.writeFileSync(context, fs.readFileSync(context, 'utf8').replace(/\| \(fill in from the repository\).*/, '| unit | 42 | | |').replace('| **Total** | **0** |', '| **Total** | **42** |'));
  const roadmap = path.join(agents, 'ROADMAP.md');
  fs.writeFileSync(roadmap, fs.readFileSync(roadmap, 'utf8').replace('**0 X**', '**42 X**'));
  const publish = (n) => fs.writeFileSync(path.join(base, 'plain', 'README.md'), `| Project | Tests |\n|---|---|\n| **[good](https://github.com/o/good)** | ${n} |\n`);
  publish(42);
  assert.strictEqual(check(base).code, 0, check(base).out);
  publish(40);
  const r = check(base);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /plain\/README\.md:3 — says 40 for good, but its PROJECT_CONTEXT\.md says 42/);
});

test('an outdated global skill is reported and synced only with --global', () => {
  const { base } = workspace();
  const skill = path.join(base, 'config', 'skills', 'pre-commit', 'SKILL.md');
  fs.cpSync(path.join(TEMPLATES, 'skills', 'pre-commit'), path.dirname(skill), { recursive: true });
  assert.strictEqual(check(base, path.join(base, 'config')).code, 0);
  age(skill);
  const r = check(base, path.join(base, 'config'));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /global skills[\s\S]*skill pre-commit differs/);
  sync(base, '--write');
  assert.match(fs.readFileSync(skill, 'utf8'), /\nold\n$/);
  assert.strictEqual(sync(base, '--global', '--write').code, 0);
  assert.strictEqual(check(base, path.join(base, 'config')).code, 0);
});

test('sync shows by default, writes only with --write, and touches only copies the project has', () => {
  const { base, agents } = workspace();
  const skill = path.join(agents, 'skills', 'pre-commit', 'SKILL.md');
  age(skill);
  age(path.join(agents, 'lint-agents.js'));
  fs.rmSync(path.join(agents, 'guards', 'check-tests.js'));
  fs.appendFileSync(path.join(agents, 'AGENTS.md'), '\nown rule\n');
  let r = sync(base);
  assert.strictEqual(r.code, 0, r.out);
  assert.match(r.out, /good\/\.agents\/lint-agents\.js/);
  assert.match(fs.readFileSync(skill, 'utf8'), /\nold\n$/, 'nothing written');
  r = sync(base, '--write', 'good');
  assert.strictEqual(r.code, 0, r.out);
  assert.strictEqual(check(base).code, 0, check(base).out);
  assert.ok(!fs.existsSync(path.join(agents, 'guards', 'check-tests.js')));
  assert.match(fs.readFileSync(path.join(agents, 'AGENTS.md'), 'utf8'), /own rule/);
});

test('sync leaves a translated skill and a file with uncommitted changes alone, and rejects an unknown project', () => {
  const { base, agents } = workspace();
  const translated = path.join(agents, 'skills', 'update-context', 'SKILL.md');
  fs.writeFileSync(translated, '---\nname: x\ndescription: "Prepara o repositório"\n---\n');
  const root = path.dirname(agents);
  const git = (...a) => assert.strictEqual(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root }).status, 0);
  git('init', '-q');
  git('add', '-A');
  git('commit', '-qm', 'x');
  const lint = path.join(agents, 'lint-agents.js');
  age(lint);
  const r = sync(base, '--write', 'good');
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /good — uncommitted changes in \.agents\/lint-agents\.js/);
  assert.match(fs.readFileSync(lint, 'utf8'), /\nold\n$/);
  git('commit', '-qam', 'y');
  assert.strictEqual(sync(base, '--write', 'good').code, 0);
  assert.doesNotMatch(fs.readFileSync(lint, 'utf8'), /\nold\n$/);
  assert.match(fs.readFileSync(translated, 'utf8'), /Prepara/);
  assert.strictEqual(sync(base, 'nope').code, 2);
});
