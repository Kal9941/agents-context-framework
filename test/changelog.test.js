const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

/** Changelog entries, newest first: { version, rules } (rules = text of `### Agent rules`, or null). */
const entries = read('CHANGELOG.md').split(/^(?=## \[)/m).slice(1).map((text) => ({
  version: text.match(/^## \[([^\]]+)\]/)[1],
  rules: (text.match(/^### Agent rules\n([\s\S]*?)(?=^### |(?![\s\S]))/m) || [])[1]?.trim() || null,
}));

test('every changelog version records its agent rules, and the newest one is the current version', () => {
  assert.strictEqual(entries[0].version, JSON.parse(read('package.json')).version);
  assert.deepStrictEqual(entries.filter((e) => !e.rules).map((e) => e.version), []);
});

test('every rule and flow of the template is in the agent rules history', () => {
  const anchors = (text) => new Set(text.match(/\b[RF]-[A-Z]+(?:-[A-Z]+)*\b/g));
  const history = anchors(entries.map((e) => e.rules || '').join('\n'));
  assert.deepStrictEqual([...anchors(read('templates/AGENTS.md'))].filter((a) => !history.has(a)), []);
});
