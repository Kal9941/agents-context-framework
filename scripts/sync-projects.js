#!/usr/bin/env node
/**
 * Brings the copies of the linter, the skills and the installed guards up to date with this checkout. Shows what would change;
 * `--write` writes it. It never commits, never installs what a project does not have, never touches `.agents/*.md` (follow the
 * CHANGELOG for the rules and the version header), and leaves pt-BR translations and files with uncommitted changes alone.
 *
 * Usage: `npm run sync:projects -- [--write] [--base=<folder>] [project...]` (default: every ACF project next to this repository)
 *        `npm run sync:projects -- --global [--write]` (the skills installed for the user, `~/.claude/skills`)
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { FRAMEWORK, GLOBAL_SKILLS, read, same, skillCopies, projectCopies, repositories } = require('./copies.js');

const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith('--'));
const write = args.includes('--write');
const base = path.resolve((args.find((a) => a.startsWith('--base=')) || '').slice(7) || path.join(FRAMEWORK, '..'));

let targets;
if (args.includes('--global')) targets = [{ name: 'global skills', repo: GLOBAL_SKILLS, copies: fs.existsSync(GLOBAL_SKILLS) ? skillCopies(GLOBAL_SKILLS) : [] }];
else {
  const projects = repositories(base).filter((r) => r.acf);
  const unknown = names.filter((n) => !projects.some((p) => p.name === n));
  if (unknown.length) {
    console.error(`❌ sync:projects — not an ACF project in ${base}: ${unknown.join(', ')}`);
    process.exit(2);
  }
  targets = projects.filter((p) => !names.length || names.includes(p.name)).map((p) => ({ ...p, copies: projectCopies(p.repo) }));
}

let blocked = 0;
for (const { name, repo, copies } of targets) {
  const outdated = copies.filter(({ src, dest }) => !same(src, dest));
  if (!outdated.length) {
    console.log(`✅ ${name} — up to date`);
    continue;
  }
  const rel = (p) => path.relative(repo, p).replace(/\\/g, '/');
  const status = spawnSync('git', ['status', '--porcelain', '--', ...outdated.map((c) => c.dest)], { cwd: repo, encoding: 'utf8' });
  if (status.status === 0 && status.stdout.trim()) {
    blocked++;
    console.log(`❌ ${name} — uncommitted changes in ${status.stdout.trim().split('\n').map((l) => l.trim().replace(/^\S+\s+/, '')).join(', ')}; commit or discard them first`);
    continue;
  }
  for (const { src, dest } of outdated) {
    if (write) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, read(src));
    }
    console.log(`${write ? 'updated' : 'would update'} ${name}/${rel(dest)}`);
  }
}
if (!write) console.log('Nothing was written; add --write to update.');
process.exit(blocked ? 1 : 0);
