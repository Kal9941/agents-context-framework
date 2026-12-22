#!/usr/bin/env node
/**
 * Checks every ACF project in a folder against this framework checkout: the linter, the skills and the guards (optional)
 * are copies of the current templates, and the current linter passes on the project. Read-only. Exit 1 when any project has a problem.
 *
 * Usage: `npm run check:projects [-- <folder>]` (default: the folder this repository is in).
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const TEMPLATES = path.join(__dirname, '..', 'templates');
const FRAMEWORK = path.join(__dirname, '..');
const LINT = path.join(TEMPLATES, 'lint-agents.js');
const LEGACY = { 'init-project-context': 'inicia-contexto-projeto', 'update-context': 'atualiza-context' }; // pt-BR skill names
const base = path.resolve(process.argv[2] || path.join(FRAMEWORK, '..'));

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const same = (a, b) => read(a) === read(b);

function problems(repo) {
  const found = [];
  const agents = path.join(repo, '.agents');
  const own = [path.join(agents, 'lint-agents.js'), path.join(repo, 'scripts', 'lint-agents.js')].find((p) => fs.existsSync(p));
  if (!own) found.push('no lint-agents.js (.agents/ or scripts/)');
  else if (!same(own, LINT)) found.push(`${path.relative(repo, own).replace(/\\/g, '/')} differs from the template`);
  for (const skill of fs.readdirSync(path.join(TEMPLATES, 'skills'))) {
    const src = path.join(TEMPLATES, 'skills', skill);
    const dest = path.join(agents, 'skills', skill);
    if (!fs.existsSync(dest)) {
      const legacy = LEGACY[skill] && fs.existsSync(path.join(agents, 'skills', LEGACY[skill]));
      if (skill !== 'request-monitor' && !legacy) found.push(`skill ${skill} is missing`);
      continue;
    }
    if (!fs.existsSync(path.join(dest, 'SKILL.md'))) {
      found.push(`skill ${skill} differs from the template (no SKILL.md)`);
      continue;
    }
    if (/^description: .*(reposit[óo]rio|sess[ãa]o)/m.test(read(path.join(dest, 'SKILL.md')))) continue; // pt-BR translation
    const differs = fs.readdirSync(src).some((f) => !fs.existsSync(path.join(dest, f)) || !same(path.join(src, f), path.join(dest, f)));
    if (differs) found.push(`skill ${skill} differs from the template`);
  }
  for (const guard of fs.readdirSync(path.join(TEMPLATES, 'guards'))) {
    const dest = path.join(agents, 'guards', guard);
    if (fs.existsSync(dest) && !same(path.join(TEMPLATES, 'guards', guard), dest)) found.push(`guard ${guard} differs from the template`);
  }
  const r = spawnSync(process.execPath, [LINT, agents], { encoding: 'utf8' });
  if (r.status !== 0) {
    const reported = r.stderr.split('\n').filter((l) => l.startsWith(' - ')).map((l) => l.slice(3));
    found.push(...(reported.length ? reported : [`linter crashed: ${(r.stderr.match(/^\w*Error.*$/m) || ['no message'])[0]}`]));
  }
  return found;
}

const without = [];
let failed = 0;
for (const name of fs.readdirSync(base).sort()) {
  const repo = path.join(base, name);
  if (!fs.statSync(repo, { throwIfNoEntry: false })?.isDirectory() || path.resolve(repo) === path.resolve(FRAMEWORK)) continue;
  if (!fs.existsSync(path.join(repo, '.agents', 'AGENTS.md'))) {
    without.push(name);
    continue;
  }
  const found = problems(repo);
  if (found.length) failed++;
  console.log(`${found.length ? '❌' : '✅'} ${name}`);
  for (const p of found) console.log(`   - ${p}`);
}
if (without.length) console.log(`without ACF: ${without.join(', ')}`);
process.exit(failed ? 1 : 0);
