#!/usr/bin/env node
/**
 * Checks every ACF project in a folder against this framework checkout: the linter, the skills and the guards (optional)
 * are copies of the current templates, and the current linter passes on the project. Also the skills installed for the user
 * (`~/.claude/skills`) and the test counts published in the README of this repository and of those without ACF (a profile).
 * Read-only: it sees each checkout as it is on disk. Exit 1 when anything has a problem.
 *
 * Usage: `npm run check:projects [-- <folder>]` (default: the folder this repository is in).
 * `npm run sync:projects` updates the copies.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { FRAMEWORK, TEMPLATES, LEGACY, GLOBAL_SKILLS, read, same, skillCopies, linterOf, projectCopies, repositories } = require('./copies.js');

const LINT = path.join(TEMPLATES, 'lint-agents.js');
const base = path.resolve(process.argv[2] || path.join(FRAMEWORK, '..'));

const outdated = (copies) => [...new Set(copies.filter(({ src, dest }) => !same(src, dest)).map((c) => `${c.label} differs from the template`))];

function problems(repo) {
  const found = [];
  const agents = path.join(repo, '.agents');
  if (!linterOf(repo)) found.push('no lint-agents.js (.agents/ or scripts/)');
  for (const skill of fs.readdirSync(path.join(TEMPLATES, 'skills'))) {
    const has = [skill, LEGACY[skill]].some((s) => s && fs.existsSync(path.join(agents, 'skills', s)));
    if (!has && skill !== 'request-monitor') found.push(`skill ${skill} is missing`);
  }
  found.push(...outdated(projectCopies(repo)));
  const r = spawnSync(process.execPath, [LINT, agents], { encoding: 'utf8' });
  const listed = (text) => text.split('\n').filter((l) => l.startsWith(' - ')).map((l) => l.slice(3));
  if (r.status !== 0) {
    const reported = listed(r.stderr);
    found.push(...(reported.length ? reported : [`linter crashed: ${(r.stderr.match(/^\w*Error.*$/m) || ['no message'])[0]}`]));
  }
  return { found, warnings: listed(r.stdout) };
}

/** Numbers alone in a table cell (`| **1,190** |` → 1190). */
const numbers = (row) => row.replace(/<!--.*?-->/g, '').split('|').map((c) => c.replace(/[*\s]/g, ''))
  .filter((c) => /^(\d+|\d{1,3}([.,]\d{3})+)$/.test(c)).map((c) => Number(c.replace(/[.,]/g, '')));

/** Rows of a README that link to a project and give another test count than its PROJECT_CONTEXT.md. */
function publishedCounts(file, label, totals) {
  return read(file).split('\n').flatMap((l, i) => {
    const name = (l.match(/^\|\s*\**\[[^\]]*\]\(https:\/\/github\.com\/[^/)]+\/([^/)#]+)\)/) || [])[1];
    const said = totals.has(name) ? numbers(l) : [];
    return said.length && !said.includes(totals.get(name)) ? [`${label}:${i + 1} — says ${said.join(' / ')} for ${name}, but its PROJECT_CONTEXT.md says ${totals.get(name)}`] : [];
  });
}

let failed = 0;
function report(name, found, warnings = []) {
  if (found.length) failed++;
  console.log(`${found.length ? '❌' : '✅'} ${name}`);
  for (const p of found) console.log(`   - ${p}`);
  for (const w of warnings) console.log(`   ⚠️ ${w}`);
}

const all = repositories(base);
const totals = new Map();
for (const { name, repo } of all.filter((r) => r.acf)) {
  const { found, warnings } = problems(repo);
  report(name, found, warnings);
  const context = path.join(repo, '.agents', 'PROJECT_CONTEXT.md');
  const row = fs.existsSync(context) && read(context).split('\n').find((l) => l.startsWith('|') && /<!--\s*R-COUNT\s*-->/.test(l));
  if (row && numbers(row).length) totals.set(name, numbers(row)[0]);
}
if (fs.existsSync(GLOBAL_SKILLS)) report('global skills', outdated(skillCopies(GLOBAL_SKILLS)));
const without = all.filter((r) => !r.acf);
const readmes = [{ name: path.basename(FRAMEWORK), repo: FRAMEWORK }, ...without].map(({ name, repo }) => [path.join(repo, 'README.md'), `${name}/README.md`]).filter(([f]) => fs.existsSync(f));
const wrong = readmes.flatMap(([file, label]) => publishedCounts(file, label, totals));
if (wrong.length) report('published counts', wrong);
if (without.length) console.log(`without ACF: ${without.map((r) => r.name).join(', ')}`);
process.exit(failed ? 1 : 0);
