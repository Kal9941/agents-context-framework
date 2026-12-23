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
      .replace(/\[HOT\](`?)$/gm, '[QUENTE]$1')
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

test('an Ack without a date does not count as an acknowledgement', () => {
  const dir = project({ 'ROADMAP.md': queue(block('F-001', 'open', ' '), block('F-002', 'done on 2026-12-18', '(by the requester)')) });
  assert.strictEqual(lint(dir).code, 0, lint(dir).out);
  const rel = sibling(dir, 'suite', block('T-001', 'passed on 2026-12-18', ' '));
  fs.appendFileSync(path.join(dir, 'AGENTS.md'), `\n- Specs: "results|${rel}|T|passed,failed"\n`);
  assert.match(lint(dir).out, /`T-001` \(opened by this repository\) is closed \(passed\) with no Ack/);
});

test('the templates give one filter for the open requests, blocked included', () => {
  const filter = (f) => fs.readFileSync(path.join(TEMPLATES, f), 'utf8').replace(/\\\|/g, '|').match(/Status:\\\*\\\* (\([^)]*\))/)[1];
  assert.strictEqual(filter('AGENTS.md'), '(open|in triage|in progress|blocked)');
  assert.strictEqual(filter('ROADMAP.md'), filter('AGENTS.md'));
});

test('a project without a merge policy is flagged; the pt-BR name is accepted', () => {
  const without = (t) => t.replace(/^- \*\*Merge policy:\*\*.*\n/m, '');
  assert.match(lint(project({ 'AGENTS.md': without })).out, /AGENTS\.md — no `\*\*Merge policy:\*\*` line/);
  const empty = lint(project({ 'AGENTS.md': (t) => t.replace(/^- \*\*Merge policy:\*\*.*$/m, '- **Merge policy:**') }));
  assert.match(empty.out, /no `\*\*Merge policy:\*\*` line/);
  const pt = lint(project({ 'AGENTS.md': (t) => without(t) + '\n- **Política de merge:** `manual`\n' }));
  assert.strictEqual(pt.code, 0, pt.out);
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

// --- Drift between docs, tools and code (v2.5.0) ---

const VERSION = require('../package.json').version;
const localEnv = { ...process.env };
delete localEnv.CI;
const git = (cwd, ...a) => {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
};
/** Lints as a developer machine does (no CI variable), or with `env` on top. */
function lintLocal(dir, env = {}) {
  const r = spawnSync(process.execPath, [LINT, dir], { encoding: 'utf8', env: { ...localEnv, ...env } });
  return { code: r.status, out: r.stdout + r.stderr };
}
const updated = (date) => (t) => t.replace('**Updated:** X', `**Updated:** ${date}`);
const sessionRow = (files) => (t) => t.replace('| | | | |', `| s1 | 2026-12-21 | ${files} | something |`);
/** Turns the fixture into a git repository with everything committed, plus `src/a.js`. */
function commitAll(dir) {
  const root = path.dirname(dir);
  fs.mkdirSync(path.join(root, 'src'));
  fs.writeFileSync(path.join(root, 'src', 'a.js'), '1\n');
  git(root, 'init', '-q');
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'x');
  return root;
}

test('package.json, the linter and the AGENTS.md template carry the same version', () => {
  const r = lint(TEMPLATES, '--template');
  assert.strictEqual(r.code, 0, r.out);
  assert.match(fs.readFileSync(LINT, 'utf8'), new RegExp(`ACF_VERSION = '${VERSION.replace(/\./g, '\\.')}'`));
});

test('AGENTS.md header with another ACF version is flagged (English and pt-BR header)', () => {
  for (const label of ['ACF template:', 'Template ACF:']) {
    const r = lint(project({ 'AGENTS.md': (t) => t.replace(/\*\*ACF template:\*\* v[\d.]+/, `**${label}** v2.3.0`) }));
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /AGENTS\.md:3 — the header says ACF v2\.3\.0, but this linter is v/);
  }
});

test('AGENTS.md without an ACF version in the header is flagged', () => {
  const r = lint(project({ 'AGENTS.md': (t) => t.replace(/\*\*ACF template:\*\* v[\d.]+/, '') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /AGENTS\.md — no `\*\*ACF template:\*\* vX\.Y\.Z` in the header/);
});

test('ROADMAP.md header older than the newest LOGS.md entry is flagged', () => {
  const logs = addToLogs(1, '- 2026-12-21 (s) · a · — · ok');
  const r = lint(project({ 'ROADMAP.md': updated('2026-12-17'), 'LOGS.md': logs }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md:3 — updated 2026-12-17, but LOGS\.md has an entry of 2026-12-21/);
  const ok = lint(project({ 'ROADMAP.md': updated('2026-12-21'), 'LOGS.md': logs }));
  assert.strictEqual(ok.code, 0, ok.out);
});

test('session row whose files are all committed is flagged', () => {
  const dir = project({ 'ROADMAP.md': sessionRow('`src/a.js`') });
  commitAll(dir);
  const r = lintLocal(dir);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md:\d+ — session row `s1` lists files with nothing left to commit/);
});

test('session row with a file still uncommitted passes (path, folder and bare name)', () => {
  for (const files of ['`src/a.js`', '`src/`', '`a.js`, `src/other.js`']) {
    const dir = project({ 'ROADMAP.md': sessionRow(files) });
    fs.writeFileSync(path.join(commitAll(dir), 'src', 'a.js'), '2\n');
    const r = lintLocal(dir);
    assert.strictEqual(r.code, 0, files + r.out);
  }
});

test('session rows are not checked on CI (the checkout is always clean)', () => {
  const dir = project({ 'ROADMAP.md': sessionRow('`src/a.js`') });
  commitAll(dir);
  const r = lintLocal(dir, { CI: 'true' });
  assert.strictEqual(r.code, 0, r.out);
});

test('backlog text that waits for a request already closed or archived is flagged', () => {
  const row = (t) => t.replace('| (no items) | | | |', '| P1-02 | Ranking | built, waits for `T-021` | §5 |\n| P1-03 | Level | waits for `T-022` | §5 |\n| P1-04 | Card | waits for `T-023` | §5 |');
  const dir = project({ 'ROADMAP.md': row });
  const rel = sibling(dir, 'suite', block('T-022', 'passed on 2026-12-18', '2026-12-18'), block('T-023', 'in triage'));
  fs.appendFileSync(path.join(dir, 'AGENTS.md'), `\n- Specs: "results|${rel}|T|passed,failed"\n`);
  const r = lint(dir);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /ROADMAP\.md:\d+ — waits for `T-021`, which is in no queue any more/);
  assert.match(r.out, /ROADMAP\.md:\d+ — waits for `T-022`, which is already closed \(passed\)/);
  assert.doesNotMatch(r.out, /T-023/);
});

test('summary of a request in another repository may lag between pending statuses, not on the outcome', () => {
  const summary = (t) => t.replace('## 1. Status\n', '## 1. Status\n- **Queues:** `T-001` open · `T-002` open · `T-003` open\n');
  const dir = project({ 'ROADMAP.md': summary });
  const rel = sibling(dir, 'suite', block('T-001', 'in triage'), block('T-002', 'blocked: no APK'), block('T-003', 'passed on 2026-12-18', '2026-12-18'));
  fs.appendFileSync(path.join(dir, 'AGENTS.md'), `\n- Specs: "results|${rel}|T|passed,failed,blocked"\n`);
  const r = lint(dir);
  assert.strictEqual(r.code, 1);
  assert.doesNotMatch(r.out, /T-001/);
  assert.match(r.out, /`T-002` is open, but its block .* says blocked/);
  assert.match(r.out, /`T-003` is open, but its block .* says passed/);
});

test('an anchor the skills depend on missing from AGENTS.md is flagged', () => {
  const r = lint(project({ 'AGENTS.md': (t) => t.replace(/R-COUNT/g, 'R-OTHER') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /AGENTS\.md — rule `\[R-COUNT\]` is missing/);
});

test('GitHub workflows that never run the docs lint are flagged', () => {
  const dir = project();
  const wf = path.join(dir, '..', '.github', 'workflows');
  fs.mkdirSync(wf, { recursive: true });
  fs.writeFileSync(path.join(wf, 'ci.yml'), 'steps:\n  - run: npm test\n');
  const r = lint(dir);
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /\.github\/workflows — no workflow runs the docs lint/);
  fs.writeFileSync(path.join(wf, 'docs.yaml'), 'steps:\n  - run: node .agents/lint-agents.js\n');
  const ok = lint(dir);
  assert.strictEqual(ok.code, 0, ok.out);
});

// ---------- Reading map × cold sections ----------

const coldSection = (heading, body = '- A lesson.') => (t) => `${t.trimEnd()}\n\n${heading}\n${body}\n`;
const mapRow = (cell) => (t) => t.replace(/^(\| Section \(cold\).*\n\|[-|]+\|\n)/m, `$1| ${cell} | what | when |\n`);

test('a cold section with no row in the Reading map is flagged, in both files with a map', () => {
  for (const f of ['AGENTS.md', 'PROJECT_CONTEXT.md']) {
    const r = lint(project({ [f]: coldSection('## 21. Emulator pitfalls') }));
    assert.strictEqual(r.code, 1, f);
    assert.match(r.out, new RegExp(`${f.replace('.', '\\.')}:\\d+ — cold section §21 has no row in the Reading map`));
  }
});

test('a Map row covers its section, its subsections, a range and an open end', () => {
  for (const [cell, heading] of [
    ['§21 Pitfalls', '## 21. Pitfalls'], ['§21 Pitfalls', '### 21.3 Emulator'], ['§21.x `[R-X]`', '### 21.3 Emulator'],
    ['§21 / §22.1 Pitfalls', '### 22.1 Emulator'], ['§21.1–§21.4 Pitfalls', '### 21.3 Emulator'], ['§21.2+ Pitfalls', '### 21.3 Emulator'],
  ]) {
    const r = lint(project({ 'AGENTS.md': (t) => coldSection(heading)(mapRow(cell)(t)) }));
    assert.doesNotMatch(r.out, /has no row in the Reading map/, `${cell} → ${heading}`);
  }
});

test('a Map row does not cover a sibling, a parent, or the same number of another file', () => {
  for (const [cell, heading] of [
    ['§21.1 Pitfalls', '### 21.10 Emulator'], ['§21.1 Pitfalls', '## 21. Pitfalls'], ['§2 Pitfalls', '## 21. Pitfalls'],
    ['`ROADMAP.md` §21', '## 21. Pitfalls'], ['§21.2+ Pitfalls', '### 21.1 Emulator'],
  ]) {
    const r = lint(project({ 'AGENTS.md': (t) => coldSection(heading)(mapRow(cell)(t)) }));
    assert.match(r.out, /has no row in the Reading map/, `${cell} → ${heading}`);
  }
});

test('a title-only parent, a [HOT] section and a heading inside a code fence need no Map row', () => {
  for (const [heading, body] of [
    ['## 21. Pitfalls', '\n### 21.1 Emulator\n- A lesson.'], ['## 21. Index [HOT]', '- Row.'], ['```md\n## 21. Sample', 'text\n```'],
  ]) {
    const r = lint(project({ 'AGENTS.md': (t) => coldSection(heading, body)(mapRow('§21.1 Emulator')(t)) }));
    assert.doesNotMatch(r.out, /has no row in the Reading map/, heading);
  }
});

test('the legacy pt-BR map is checked too', () => {
  const r = lint(project({ 'AGENTS.md': (t) => coldSection('## 21. Armadilhas')(t.replace(/^## Reading map/m, '## Mapa de leitura')) }));
  assert.match(r.out, /cold section §21 has no row/);
});

test('a Map row for a section that does not exist is flagged', () => {
  const r = lint(project({ 'AGENTS.md': mapRow('§21 Pitfalls') }));
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /AGENTS\.md:\d+ — the Reading map points to §21, which does not exist/);
});

test('a parent section with its own lessons needs a Map row even when its subsections have one', () => {
  const r = lint(project({ 'AGENTS.md': (t) => coldSection('## 21. Pitfalls', '- A lesson.\n\n### 21.1 Emulator\n- Another.')(mapRow('§21.1 Emulator')(t)) }));
  assert.match(r.out, /cold section §21 has no row/);
});

test('a [HOT] tag in backticks, as the template writes it, counts toward the hot ceiling', () => {
  for (const tag of ['`[HOT]`', '`[QUENTE]`']) {
    const big = `- ${'x'.repeat(900)}\n`.repeat(40);
    const r = lint(project({ 'PROJECT_CONTEXT.md': (t) => t.replace('### 10.0 Index `[HOT]`\n', `### 10.0 Index ${tag}\n${big}`) }));
    assert.strictEqual(r.code, 1, tag);
    assert.match(r.out, /PROJECT_CONTEXT\.md — hot part .* \(ceiling 30 KB\)/);
  }
});

// ---------- v2.9.0: audit findings ----------

test('a missing core file is flagged', () => {
  for (const f of DOCS) {
    const dir = project();
    fs.rmSync(path.join(dir, f));
    const r = lint(dir);
    assert.strictEqual(r.code, 1, f);
    assert.match(r.out, new RegExp(`${f.replace('.', '\\.')} — file missing`));
  }
});

test('headings and comments inside code fences are text', () => {
  const fence = '```bash\n# 1. install\n### 3.3 sample\n<!-- end-hot -->\n```\n';
  const ok = lint(project({ 'AGENTS.md': (t) => `${t}\n${fence}\n${fence}` }));
  assert.strictEqual(ok.code, 0, ok.out);
  const big = `\n### 10.9 Big index [HOT]\n\`\`\`bash\n# run\n\`\`\`\n${'| row |\n'.repeat(5000)}`;
  const r = lint(project({ 'PROJECT_CONTEXT.md': (t) => t + big }));
  assert.match(r.out, /PROJECT_CONTEXT\.md — hot part .* \(ceiling 30 KB\)/);
});

test('a queue status with hyphens or extra words is read; an unknown one is flagged', () => {
  const ok = lint(project({ 'ROADMAP.md': queue(block('F-001', 'in-triage'), block('F-002', 'done in PR #12'), block('F-003', 'passed-partially (2 of 3)')) }));
  assert.strictEqual(ok.code, 0, ok.out);
  const r = lint(project({ 'ROADMAP.md': queue(block('F-001', 'opn')) }));
  assert.match(r.out, /`F-001` has no known status/);
});

test('the queue summary is compared however the status is punctuated', () => {
  const summary = (text) => (t) => queue(block('B-001', 'open'))(t).replace(/^<!-- end-hot -->$/m, `- **Queues:** ${text}\n\n<!-- end-hot -->`);
  for (const text of ['`B-001`: done', '`B-001` (done)', '`B-001` — done', '**`B-001`** done']) {
    assert.match(lint(project({ 'ROADMAP.md': summary(text) })).out, /the summary says `B-001` is done, but its block/, text);
  }
  const ok = lint(project({ 'ROADMAP.md': summary('`B-001` (open)') }));
  assert.strictEqual(ok.code, 0, ok.out);
});

test('a summary left behind by the last archived request is flagged', () => {
  const r = lint(project({
    'AGENTS.md': specs('incoming|.agents/ROADMAP.md|B|open,in-triage,acked'),
    'ROADMAP.md': (t) => t.replace(/^<!-- end-hot -->$/m, '- **Queues:** `B-001` open\n- waits for `B-002`\n\n<!-- end-hot -->'),
  }));
  assert.match(r.out, /`B-001` is open, but it is in no queue any more/);
  assert.match(r.out, /waits for `B-002`, which is in no queue any more/);
});

test('a session row whose files are dirty in another worktree, or written with backslashes, passes', () => {
  const dir = project({ 'ROADMAP.md': sessionRow('`src\\a.js`') });
  const root = commitAll(dir);
  fs.writeFileSync(path.join(root, 'src', 'a.js'), '2\n');
  const here = lintLocal(dir);
  assert.strictEqual(here.code, 0, here.out);
  const linked = path.join(root, '..', 'linked');
  assert.strictEqual(spawnSync('git', ['worktree', 'add', '-q', '--detach', linked], { cwd: root }).status, 0);
  const there = lintLocal(path.join(linked, '.agents'));
  assert.doesNotMatch(there.out, /session row/);
});

test('a bold ID in the backlog table counts as its row; a lock folder may be absent', () => {
  const r = lint(project({
    'AGENTS.md': (t) => `${t}\n- Locks live in \`.agents/locks/\`.\n`,
    'ROADMAP.md': (t) => t.replace('| (no items) | | | |', '| **P1-02** | Ranking | text | §5 |'),
    'LOGS.md': addToLogs(2, '- 2026-12-14 P1-02 ranking delivered'),
  }));
  assert.match(r.out, /P1-02 is delivered in LOGS\.md/);
  assert.doesNotMatch(r.out, /locks/);
});

// --- Canonical count and its anchors (v2.10.0) ---

const TOTAL_ROW = '| **Total** | **0** | | <!-- R-COUNT --> |';
/** Counts table of PROJECT_CONTEXT.md §1: 30 unit + 12 e2e = 42, plus the optional edits. */
const counts = (rows = '| unit | 30 | | |\n| e2e | 12 | | |', total = '| **Total** | **42** | | <!-- R-COUNT --> |') => (t) => {
  assert.ok(t.includes(TOTAL_ROW), 'the template lost its anchored Total row');
  return t.replace('| (fill in from the repository) | | | |', rows).replace(TOTAL_ROW, total);
};
const status = (line) => (t) => t.replace(/^- \*\*0 X\*\*.*$/m, line);
const README_OK = '# X\n\n> **42 tests** (30 unit + 12 e2e) <!-- R-COUNT -->\n';
/** Project with 42 tests stated in the three places, all anchored; `files` = other files of the repository. */
function counted({ context = counts(), roadmap = status('- **42 tests** <!-- R-COUNT -->'), readme = README_OK, files = {}, edits = {} } = {}) {
  const dir = project({ 'PROJECT_CONTEXT.md': context, 'ROADMAP.md': roadmap, ...edits });
  const root = path.dirname(dir);
  if (readme !== null) fs.writeFileSync(path.join(root, 'README.md'), readme);
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), text);
  }
  return dir;
}
const passes = (dir) => {
  const r = lint(dir);
  assert.strictEqual(r.code, 0, r.out);
};
const fails = (dir, re) => {
  const r = lint(dir);
  assert.strictEqual(r.code, 1, r.out);
  assert.match(r.out, re);
};

test('a count that agrees in the three places passes, whatever the column, language or line ending', () => {
  passes(counted());
  passes(counted({ readme: null }));
  passes(counted({ readme: README_OK.replace(/\n/g, '\r\n') }));
  passes(counted({ context: counts('| unit | a | b | 30 |\n| e2e | a | b | 12 |', '| **Total no repositório** | | | **42** <!-- R-COUNT --> |') }));
  passes(counted({ context: counts('| unit | 1,000 | | |\n| e2e | 190 | | |', '| **Total** | **1,190** | | <!-- R-COUNT --> |'), roadmap: status('- **1190 testes** <!-- R-COUNT -->'), readme: '**1.190 tests** <!-- R-COUNT -->\n' }));
});

test('the counts table needs exactly one anchored total with a number', () => {
  fails(counted({ context: counts(undefined, '| **Total** | **42** | | |') }), /PROJECT_CONTEXT\.md — §1 has no `Total` row with the `<!-- R-COUNT -->` anchor/);
  fails(counted({ context: counts('| unit | 42 | | <!-- R-COUNT --> |') }), /PROJECT_CONTEXT\.md — §1 has 2 rows/);
  fails(counted({ context: counts(undefined, '| **Total** | many | | <!-- R-COUNT --> |') }), /anchored total row has no number/);
});

test('the rows and the subtotals of the counts table add up to the total', () => {
  fails(counted({ context: counts('| unit | 30 | | |\n| e2e | 11 | | |') }), /rows add up to 41, but the total says 42/);
  passes(counted({ context: counts('| unit | 30 | | |\n| e2e | 12 | | |\n| migrations | 25 (2 private) | | |') }));
  const files = '| a | 10 | | |\n| b | 20 | | |\n| c | 12 | | |\n| Subtotal unit | 30 | | |\n';
  passes(counted({ context: counts(files + '| Subtotal e2e | 12 | | |') }));
  fails(counted({ context: counts(files + '| Subtotal e2e | 11 | | |') }), /subtotals add up to 41, but the total says 42/);
});

test('ROADMAP.md §1 and the README must state the total with its anchor', () => {
  fails(counted({ roadmap: status('- something else') }), /ROADMAP\.md — §1 does not state the test count with its `<!-- R-COUNT -->` anchor/);
  fails(counted({ readme: '# X\n' }), /README\.md — does not state the test count/);
  fails(counted({ readme: '# X\n\n`42 tests <!-- R-COUNT -->`\n' }), /README\.md — does not state the test count/);
  fails(counted({ readme: '# X\n\n```md\n42 tests <!-- R-COUNT -->\n```\n' }), /README\.md — does not state the test count/);
});

test('an anchored line with another number is flagged, in any markdown file', () => {
  fails(counted({ roadmap: status('- **41 tests** <!-- R-COUNT -->') }), /ROADMAP\.md:\d+ — the count is 42 .*this anchored line does not say it/);
  fails(counted({ readme: '**41 tests** <!-- R-COUNT -->\n' }), /README\.md:1 — the count is 42/);
  fails(counted({ readme: '**142 tests**, v42.1, 4,242 runs <!-- R-COUNT -->\n' }), /README\.md:1 — the count is 42/);
  const dir = counted({ files: { 'docs/strategy.md': 'The 41 tests run daily. <!-- R-COUNT -->\n' } });
  commitAll(dir);
  fails(dir, /docs\/strategy\.md:1 — the count is 42/);
});

test('in a table row the number cell counts, not a number in the text', () => {
  const table = (qty) => `${README_OK}\n| Suite | Tests | Notes |\n|---|---|---|\n| **Total** | **${qty}** | 42 tests with the legacy ones <!-- R-COUNT --> |\n`;
  passes(counted({ readme: table(42) }));
  fails(counted({ readme: table(30) }), /README\.md:7 — the count is 42/);
});

test('a keyed anchor follows the row of that type, badges included', () => {
  const badge = (n) => `${README_OK}\n![unit](https://img.shields.io/badge/unit-${n}%20tests-green) <!-- R-COUNT: unit -->\n`;
  passes(counted({ readme: badge(30) }));
  fails(counted({ readme: badge(29) }), /README\.md:5 — the count of `unit` is 30/);
  fails(counted({ readme: README_OK + '\n30 <!-- R-COUNT: smoke -->\n' }), /README\.md:5 — anchor `R-COUNT: smoke` matches no row/);
  fails(counted({ readme: README_OK + '\n30 <!-- R-COUNT unit -->\n' }), /README\.md:5 — anchor `R-COUNT unit` matches no row/);
  const files = '| a | 10 | | |\n| b | 20 | | |\n| c | 12 | | |\n| Subtotal unit | 30 | | |\n| Subtotal e2e | 12 | | |';
  passes(counted({ context: counts(files), readme: badge(30) }));
});

test('the total repeated without an anchor is flagged', () => {
  fails(counted({ readme: README_OK + '\nAll 42 tests run in CI.\n' }), /README\.md:5 — repeats the test count without an anchor/);
  fails(counted({ readme: README_OK + '\n![x](https://img.shields.io/badge/suite-42%20tests-green)\n' }), /README\.md:5 — repeats/);
  fails(counted({ readme: README_OK + '\n| Suite | Tests |\n|---|---|\n| **Total** | **42** |\n' }), /README\.md:7 — repeats/);
  fails(counted({ roadmap: status('- **42 tests** <!-- R-COUNT -->\n- 42 `@Test`, all green') }), /ROADMAP\.md:\d+ — repeats/);
  passes(counted({ readme: README_OK + '\nIssue 42 is closed; 30 tests are unit.\n\n```\n42 tests passed\n```\n' }));
});

test('history keeps the count of its day, and a project with no tests needs no anchor elsewhere', () => {
  const dir = counted({
    files: { 'CHANGELOG.md': '- 12 tests <!-- R-COUNT -->\n', 'docs/superpowers/specs/x.md': '12 tests <!-- R-COUNT -->\n' },
    edits: { 'LOGS.md': (t) => t + '\n12 tests <!-- R-COUNT -->\n' },
  });
  commitAll(dir);
  passes(dir);
  const empty = project();
  fs.writeFileSync(path.join(path.dirname(empty), 'README.md'), '# X\n');
  passes(empty);
});

// --- Content, not only presence (v2.11.0) ---

test('an impossible or future date is flagged', () => {
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  fails(project({ 'LOGS.md': addToLogs(1, '- 2026-13-45 (s) · x') }), /LOGS\.md:\d+ — 2026-13-45 is not a date/);
  fails(project({ 'ROADMAP.md': updated('2099-01-01') }), /ROADMAP\.md:3 — 2099-01-01 is in the future/);
  fails(project({ 'LOGS.md': addToLogs(1, `- ${day(3)} (s) · x`) }), /is in the future/);
  passes(project({ 'ROADMAP.md': updated(day(0)), 'LOGS.md': addToLogs(1, `- ${day(0)} (s) · x`) }));
});

test('a Reading map row with an empty "Read when" is flagged', () => {
  for (const cell of ['', '-', '—']) {
    fails(project({ 'PROJECT_CONTEXT.md': (t) => t.replace(/^(\| §7 .*?\|.*?\|).*\|$/m, `$1 ${cell} |`) }), /PROJECT_CONTEXT\.md:\d+ — the Reading map row of §7 has no "Read when"/);
  }
});

test('a docs lint that only a comment of the workflow mentions does not count', () => {
  const dir = project();
  const flows = path.join(path.dirname(dir), '.github', 'workflows');
  fs.mkdirSync(flows, { recursive: true });
  fs.writeFileSync(path.join(flows, 'ci.yml'), 'steps:\n  # - run: node .agents/lint-agents.js\n  - run: npm test # docs:lint later\n');
  fails(dir, /no workflow runs the docs lint/);
});

test('an installed guard that nothing calls is a warning, not an error', () => {
  const dir = project();
  const root = path.dirname(dir);
  const write = (f, text) => {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), text);
  };
  for (const g of ['check-tests.js', 'check-commits.js', 'ask-destructive.js']) write(`.agents/guards/${g}`, '');
  write('.claude/settings.json', '{}');
  write('package.json', '{"scripts":{"guard:commits":"node .agents/guards/check-commits.js"}}');
  write('.github/workflows/ci.yml', 'steps:\n  - run: node .agents/lint-agents.js\n  - run: npm run guard:commits\n  # check-tests.js\n');
  let r = lint(dir);
  assert.strictEqual(r.code, 0, r.out);
  assert.match(r.out, /⚠️ docs:lint — 2 warning/);
  assert.match(r.out, /guards\/check-tests\.js is installed but no workflow/);
  assert.match(r.out, /guards\/ask-destructive\.js is installed but .*settings\.json/);
  assert.doesNotMatch(r.out, /check-commits/);
  write('.claude/settings.json', '{"hooks":"ask-destructive.js"}');
  write('.github/workflows/ci.yml', 'steps:\n  - run: node .agents/lint-agents.js\n  - run: npm run guard:commits\n  - run: node .agents/guards/check-tests.js origin/main\n');
  r = lint(dir);
  assert.doesNotMatch(r.out, /warning/);
});

test('a common rule missing from the hot part is a warning', () => {
  const r = lint(project({ 'AGENTS.md': (t) => t.replace(/^\|.*`\[R-TESTGUARD\]`.*\n/m, '') }));
  assert.strictEqual(r.code, 0, r.out);
  assert.match(r.out, /rule `\[R-TESTGUARD\]` is not in the hot part/);
  for (const row of ['| Changing a test | `[R-OWN]` (`[R-TESTGUARD]`; stricter): ask |', '| Changing a test (`[R-TESTGUARD]`) | `[R-OWN]`: ask |']) {
    const own = lint(project({ 'AGENTS.md': (t) => t.replace(/^\|.*`\[R-TESTGUARD\]`.*$/m, row) }));
    assert.doesNotMatch(own.out, /TESTGUARD/, row);
  }
});
