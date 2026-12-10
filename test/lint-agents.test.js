const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const LINT = path.join(ROOT, 'templates', 'lint-agents.js');
const TEMPLATES = path.join(ROOT, 'templates');
const DOCS = ['AGENTS.md', 'PROJECT_CONTEXT.md', 'ROADMAP.md', 'LOGS.md'];

function lint(dir, ...flags) {
  const r = spawnSync(process.execPath, [LINT, dir, ...flags], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

/** Copy of the templates with every placeholder filled in, plus optional edits per file. */
function project(edits = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-lint-'));
  for (const f of DOCS) {
    let text = fs.readFileSync(path.join(TEMPLATES, f), 'utf8').replace(/\{\{[A-Z][A-Z0-9_]*\}\}/g, 'X');
    if (edits[f]) text = edits[f](text);
    fs.writeFileSync(path.join(dir, f), text);
  }
  return dir;
}

test('templates pass in --template mode', () => {
  const r = lint(TEMPLATES, '--template');
  assert.strictEqual(r.code, 0, r.out);
});

test('templates fail without --template (unfilled placeholders)', () => {
  const r = lint(TEMPLATES);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /unfilled placeholder: \{\{PROJECT\}\}/);
});

test('filled-in project passes', () => {
  const r = lint(project());
  assert.strictEqual(r.code, 0, r.out);
});

test('numeric mustache content like {{1}} is not a placeholder', () => {
  const r = lint(project({ 'LOGS.md': (t) => t + '\n- template value `{{1}}` and `{{0}}`\n' }));
  assert.strictEqual(r.code, 0, r.out);
});

test('same number on different heading levels is allowed', () => {
  const r = lint(project({ 'PROJECT_CONTEXT.md': (t) => t + '\n### 1. `1.login.feature`\n' }));
  assert.strictEqual(r.code, 0, r.out);
});

test('same number on the same heading level is flagged', () => {
  const r = lint(project({ 'AGENTS.md': (t) => t + '\n### 3.3 Another section\n' }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /section ### 3\.3 duplicated/);
});

test('missing marker is flagged', () => {
  const r = lint(project({ 'ROADMAP.md': (t) => t.replace(/^<!-- end-hot -->$/m, '') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md — marker <!-- end-hot --> missing/);
});

test('legacy pt-BR marker, tag and map heading are accepted', () => {
  const legacy = (t) =>
    t
      .replace(/^<!-- end-hot -->$/m, '<!-- fim-quente -->')
      .replace(/\[HOT\]$/gm, '[QUENTE]')
      .replace(/^## Reading map/m, '## Mapa de leitura');
  const r = lint(project({ 'AGENTS.md': legacy, 'PROJECT_CONTEXT.md': legacy, 'ROADMAP.md': legacy }));
  assert.strictEqual(r.code, 0, r.out);
});

test('[HOT] section above the marker is flagged', () => {
  const r = lint(project({ 'ROADMAP.md': (t) => t.replace('## 1. Status', '## 1. Status [HOT]') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /\[HOT\] section above the marker/);
});

test('line over the ceiling is flagged', () => {
  const r = lint(project({ 'LOGS.md': (t) => t + '\n' + 'x'.repeat(1001) + '\n' }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /line with 1001 characters/);
});

test('[HOT] sections below the marker count toward the hot ceiling', () => {
  const big = '\n### 10.9 Big index [HOT]\n' + ('| row |\n'.repeat(5000));
  const r = lint(project({ 'PROJECT_CONTEXT.md': (t) => t + big }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /PROJECT_CONTEXT\.md — hot part .* \(ceiling 30 KB\)/);
});
