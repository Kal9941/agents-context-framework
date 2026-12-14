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

// --- LOGS.md and ROADMAP.md (v2.2.0) ---

/** Adds lines right after a LOGS.md section heading (`## 1.` or `## 2.`) and its `>` note. */
function addToLogs(section, ...entries) {
  return (t) => t.replace(new RegExp(`(^## ${section}\\.[^\\n]*\\n(?:>[^\\n]*\\n)*)`, 'm'), `$1${entries.join('\n')}\n`);
}

test('ROADMAP.md and LOGS.md have a 600-character line ceiling', () => {
  const r = lint(project({ 'ROADMAP.md': (t) => t + '\n' + 'x'.repeat(601) + '\n' }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md:\d+ — line with 601 characters \(max 600\)/);
  const ok = lint(project({ 'AGENTS.md': (t) => t + '\n' + 'x'.repeat(900) + '\n' }));
  assert.strictEqual(ok.code, 0, ok.out);
});

test('well-formed LOGS.md entries pass', () => {
  const r = lint(project({
    'LOGS.md': (t) => addToLogs(2, '- 2026-12-12 · P1-02 · PR #2 · green.', '  second line of the entry', '- 2026-12-11 · P1-01 · PR #1 · green.')(
      addToLogs(1, '- 2026-12-12 (s1) · a · #1 · ok', '- 2026-12-12 (s2) · b · #2 · ok', '- 2026-12-10 (s1) · c · — · ok')(t)),
  }));
  assert.strictEqual(r.code, 0, r.out);
});

test('LOGS.md entry without a leading date is flagged', () => {
  const r = lint(project({ 'LOGS.md': addToLogs(2, '- (history, see README) · v1.0 foundation') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /LOGS\.md:\d+ — entry in §2 does not start with a date/);
});

test('LOGS.md entries out of date order are flagged', () => {
  const r = lint(project({ 'LOGS.md': addToLogs(1, '- 2026-12-10 (s) · a · — · ok', '- 2026-12-12 (s) · b · — · ok') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /LOGS\.md:\d+ — §1 entry dated 2026-12-12 below an older one \(2026-12-10\)/);
});

test('LOGS.md §2 entry over 3 lines is flagged', () => {
  const r = lint(project({ 'LOGS.md': addToLogs(2, '- 2026-12-12 · P1-02 · a', '  - b', '  - c', '  - d') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /LOGS\.md:\d+ — §2 entry with 4 lines \(max 3\)/);
});

test('item delivered in LOGS.md §2 but still in the backlog table is flagged', () => {
  const row = (t) => t.replace('| (no items) | | | |', '| P1-02 | Mock mode | summary | §5 |');
  const r = lint(project({ 'ROADMAP.md': row, 'LOGS.md': addToLogs(2, '- 2026-12-12 · **P1-02** mock mode · PR #2 · green.') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md — P1-02 is delivered in LOGS\.md §2 \(line \d+\) but still in the backlog table/);
});

test('partial delivery or sub-item in LOGS.md §2 does not flag the backlog row', () => {
  const row = (t) => t.replace('| (no items) | | | |', '| P1-02 | Mock mode | summary | §5 |\n| P2-08 | Release | summary | §5 |');
  const logs = addToLogs(2, '- 2026-12-12 · P1-02 partial: first block · PR #2.', '- 2026-12-11 · **P2-08.04** session cache · PR #1.');
  const r = lint(project({ 'ROADMAP.md': row, 'LOGS.md': logs }));
  assert.strictEqual(r.code, 0, r.out);
});
