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
  // <base>/repo/.agents holds the docs; siblings (queues of other repositories) go in <base>/<name>/.agents
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-lint-'));
  const dir = path.join(base, 'repo', '.agents');
  fs.mkdirSync(path.join(dir, 'skills'), { recursive: true });
  for (const f of DOCS) {
    let text = fs.readFileSync(path.join(TEMPLATES, f), 'utf8').replace(/\r\n/g, '\n').replace(/\{\{[A-Z][A-Z0-9_]*\}\}/g, 'X');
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

// --- Request queues, ROADMAP map and paths (v2.4.0) ---

const block = (id, status, ack) => [`- **ID:** \`${id}\``, '- **Request:** something', `- **Status:** ${status}`, ...(ack ? [`- **Ack:** ${ack}`] : [])].join('\n');
/** Appends request blocks to the template's §6 queue section. */
const queue = (...blocks) => (t) => t + '\n### Requests\n' + blocks.join('\n') + '\n';
/** Writes a sibling repository's ROADMAP.md next to the project and returns its path relative to the project root. */
function sibling(dir, name, ...blocks) {
  const sib = path.join(dir, '..', '..', name, '.agents');
  fs.mkdirSync(sib, { recursive: true });
  fs.writeFileSync(path.join(sib, 'ROADMAP.md'), '# ROADMAP\n\n## 6. Queue\n### Requests\n' + blocks.join('\n') + '\n');
  return `../${name}/.agents/ROADMAP.md`;
}
const specs = (...s) => (t) => t + '\n- Specs: ' + s.map((x) => `"${x}"`).join(' ') + '\n';

test('open and closed-but-unacknowledged requests stay in the queue', () => {
  const r = lint(project({ 'ROADMAP.md': queue(block('F-001', 'open'), block('F-002', 'done on 2026-12-18'), block('F-003', 'blocked: no data')) }));
  assert.strictEqual(r.code, 0, r.out);
});

test('closed and acknowledged request still in the queue is flagged (it belongs in LOGS.md)', () => {
  const r = lint(project({ 'ROADMAP.md': queue(block('F-001', 'done on 2026-12-14', '2026-12-14'), block('F-002', 'concluído em 2026-12-14', '2026-12-15')) }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /`F-001` is closed \(done\) and acknowledged: move it to LOGS\.md §1/);
  assert.match(r.out, /`F-002` is closed \(done\) and acknowledged/);
});

test('Ack on a request that is not closed is flagged', () => {
  const r = lint(project({ 'ROADMAP.md': queue(block('F-001', 'in triage (2026-12-18)', '2026-12-18')) }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /`F-001` has an Ack but is not closed \(in-triage\)/);
});

test('a closed result of a request this repository opened needs its Ack', () => {
  const dir = project();
  const rel = sibling(dir, 'suite', block('T-001', 'passed on 2026-12-18'), block('T-002', 'passed partially: 1, 2', '2026-12-18'),
    block('T-003', 'blocked: no APK'), block('T-004', 'in triage'), block('S-001', 'done on 2026-12-18'));
  fs.appendFileSync(path.join(dir, 'AGENTS.md'), `\n- Specs: "incoming|.agents/ROADMAP.md|F|open,in-triage,acked" "results|${rel}|T|passed,passed-partially,failed,blocked"\n`);
  const r = lint(dir);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /suite\/\.agents\/ROADMAP\.md:\d+ — `T-001` \(opened by this repository\) is closed \(passed\) with no Ack/);
  assert.doesNotMatch(r.out, /T-002|T-003|T-004|S-001/);
});

test('a results spec whose sibling repository is not checked out is skipped', () => {
  const r = lint(project({ 'AGENTS.md': specs('results|../absent/.agents/ROADMAP.md|T|passed,failed') }));
  assert.strictEqual(r.code, 0, r.out);
});

test('queue summary in the hot part must match the blocks and name every pending request', () => {
  const summary = (t) => t.replace('## 1. Status\n', '## 1. Status\n- **Queues:** `F-001` open · `F-002` done · `F-009` in triage · `F-004` done, archived\n');
  const r = lint(project({ 'ROADMAP.md': (t) => queue(block('F-001', 'in triage (2026-12-18)'), block('F-002', 'done on 2026-12-18'), block('F-003', 'open'))(summary(t)) }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /the summary says `F-001` is open, but its block \(ROADMAP\.md:\d+\) says in-triage/);
  assert.match(r.out, /the summary says `F-009` is in-triage, but it is in no queue any more/);
  assert.match(r.out, /`F-003` \(ROADMAP\.md:\d+\) is pending but missing from the queue summary/);
  assert.doesNotMatch(r.out, /F-002|F-004/);
});

test('ROADMAP numbered differently from the template needs a ROADMAP map in the AGENTS.md hot part', () => {
  const renumber = (t) => t.replace('## 2. Active Prioritized Backlog', '## 2. Release plan').replace(/^## 4\. .*$/m, '## 4. Open decisions');
  const r = lint(project({ 'ROADMAP.md': renumber }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md is numbered differently from the template \(§2 is not the backlog table; §4 is not the uncommitted changes per session\)/);
  const map = (t) => t.replace('### 6.1 `init-project-context`', '**ROADMAP map:** backlog table §3 · item details §5 · session rows: none (single session)\n\n### 6.1 `init-project-context`');
  const ok = lint(project({ 'ROADMAP.md': renumber, 'AGENTS.md': map }));
  assert.strictEqual(ok.code, 0, ok.out);
});

test('a missing skill folder quoted in AGENTS.md is flagged; plain files are not', () => {
  const r = lint(project({ 'AGENTS.md': (t) => t + '\n- `request-monitor` lives in `.claude/skills/`; no `.claude/locks.json`.\n' }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /path `\.claude\/skills\/` does not exist/);
  assert.doesNotMatch(r.out, /locks\.json/);
});

test('the template note that mentions the ROADMAP map does not count as a map', () => {
  const renumber = (t) => t.replace(/^## 4\. .*$/m, '## 4. Open decisions');
  const r = lint(project({ 'ROADMAP.md': renumber }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /declare a `\*\*ROADMAP map:\*\*` line/);
});
