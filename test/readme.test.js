const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

test('docs/rules.md explains every rule of the template checklists, and no other', () => {
  const template = read('templates/AGENTS.md');
  const checklist = template.slice(template.indexOf('## 0. Core Guidelines'), template.indexOf('## 1. Agent governance'));
  const rows = checklist.split('\n').filter((l) => l.startsWith('|')).join('\n');
  const known = new Set(template.match(/\bR-[A-Z]+(?:-[A-Z]+)*\b/g));
  const section = read('docs/rules.md');
  const explained = new Set([...section.matchAll(/^\| `\[(R-[A-Z-]+)\]`/gm)].map((m) => m[1]));
  const missing = [...new Set([...rows.matchAll(/\[(R-[A-Z-]+)\]/g)].map((m) => m[1]))].filter((a) => !explained.has(a));
  assert.deepStrictEqual(missing, [], 'rules missing from docs/rules.md');
  assert.deepStrictEqual([...explained].filter((a) => !known.has(a)), [], 'docs/rules.md explains rules the template does not have');
});

test('the README states the real numbers: tests of this repository, rules per profile', () => {
  const tests = fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js'))
    .reduce((sum, f) => sum + read(`test/${f}`).split('\n').filter((l) => l.startsWith('test(')).length, 0);
  const anchored = read('README.md').split('\n').filter((l) => /<!--\s*R-COUNT\s*-->/.test(l));
  assert.ok(anchored.length, 'no line states the test count');
  for (const l of anchored) assert.match(l, new RegExp(`\\b${tests} tests\\b`));

  const rules = read('docs/rules.md').split('<details>').slice(1).map((s) => s.match(/^\| `\[R-/gm).length);
  const headings = [...read('docs/rules.md').matchAll(/<summary><b>.*?: (\d+) rules/g)].map((m) => Number(m[1]));
  assert.deepStrictEqual(headings, rules);
  const [, total, every, qa, dev] = read('README.md').match(/\[(\d+) rules.*?: (\d+) for every project, (\d+) for test suites, (\d+) for code/).map(Number);
  assert.deepStrictEqual([every, qa, dev, total], [...rules, rules.reduce((a, b) => a + b)]);

  const savings = [...read('docs/memory.md').matchAll(/\| (\d+)% \|$/gm)].map((m) => Number(m[1]));
  const stated = [...read('README.md').matchAll(/(\d+)% to (\d+)% smaller/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.ok(stated.length, 'the README does not state the startup saving');
  for (const range of stated) assert.deepStrictEqual(range, [Math.min(...savings), Math.max(...savings)]);
});

test('every relative link of the README, AGENTS.md and docs/ leads to a file, and to a heading when it has one', () => {
  const slugs = (f) => read(f).split('\n').filter((l) => /^#{1,6} /.test(l))
    .map((l) => l.replace(/^#+ /, '').toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/ /g, '-'));
  const broken = [];
  for (const file of ['README.md', 'AGENTS.md', ...fs.readdirSync(path.join(ROOT, 'docs')).map((f) => `docs/${f}`)]) {
    for (const [, target] of read(file).matchAll(/\]\((?!https?:|mailto:)([^)\s]+)\)/g)) {
      const [to, hash] = target.split('#');
      const dest = to ? path.posix.join(path.posix.dirname(file), to) : file;
      if (!fs.existsSync(path.join(ROOT, dest)) || (hash && !slugs(dest).includes(hash))) broken.push(`${file} → ${target}`);
    }
  }
  assert.deepStrictEqual(broken, []);
});

test('the subagent model setting is the same in the setup guide and the startup skill, and pins no model', () => {
  const blocks = [...read('docs/setup.md').matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]).filter((b) => b.includes('SUBAGENT_MODEL'));
  assert.strictEqual(blocks.length, 1);
  assert.deepStrictEqual(JSON.parse(blocks[0]), { env: { CLAUDE_CODE_SUBAGENT_MODEL_FORCE: '1' } });
  assert.match(read('templates/skills/init-project-context/SKILL.md'), /"CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1"/);
});

test('whoever fills in the templates is told, at the placeholder, that the operator chooses the stack', () => {
  const stack = read('templates/PROJECT_CONTEXT.md').match(/^## 2\. .*\n([\s\S]*?)^---$/m)[1];
  assert.match(stack, /\{\{STACK\}\}/);
  assert.match(stack, /`\[R-STACK\]`.*ask/);
  assert.match(read('templates/skills/init-project-context/SKILL.md'), /\{\{STACK\}\}/);
});
