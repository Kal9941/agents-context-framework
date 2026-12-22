const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

test('the README rules section explains every rule of the template checklists, and no other', () => {
  const template = read('templates/AGENTS.md');
  const checklist = template.slice(template.indexOf('## 0. Core Guidelines'), template.indexOf('## 1. Agent governance'));
  const rows = checklist.split('\n').filter((l) => l.startsWith('|')).join('\n');
  const known = new Set(template.match(/\bR-[A-Z]+(?:-[A-Z]+)*\b/g));
  const readme = read('README.md');
  const start = readme.indexOf('### 📜 The rules, one by one');
  assert.ok(start > 0, 'README has no rules section');
  const section = readme.slice(start, readme.indexOf('\n### ', start + 5));
  const explained = new Set([...section.matchAll(/^\| `\[(R-[A-Z-]+)\]`/gm)].map((m) => m[1]));
  const missing = [...new Set([...rows.matchAll(/\[(R-[A-Z-]+)\]/g)].map((m) => m[1]))].filter((a) => !explained.has(a));
  assert.deepStrictEqual(missing, [], 'rules missing from the README');
  assert.deepStrictEqual([...explained].filter((a) => !known.has(a)), [], 'README explains rules the template does not have');
});
