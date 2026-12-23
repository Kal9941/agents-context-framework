/** Which files of a project are copies of the templates: shared by `check-projects.js` (compares) and `sync-projects.js` (writes). */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const FRAMEWORK = path.join(__dirname, '..');
const TEMPLATES = path.join(FRAMEWORK, 'templates');
const LEGACY = { 'init-project-context': 'inicia-contexto-projeto', 'update-context': 'atualiza-context' }; // pt-BR skill names
const GLOBAL_SKILLS = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'skills');

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const same = (a, b) => fs.existsSync(b) && read(a) === read(b);

/** Copies of the template skills in `dir`: { label, src, dest }. A pt-BR translation is not a copy. */
function skillCopies(dir) {
  return fs.readdirSync(path.join(TEMPLATES, 'skills')).flatMap((skill) => {
    const src = path.join(TEMPLATES, 'skills', skill);
    const dest = path.join(dir, skill);
    const main = path.join(dest, 'SKILL.md');
    if (!fs.existsSync(dest) || (fs.existsSync(main) && /^description: .*(reposit[óo]rio|sess[ãa]o)/m.test(read(main)))) return [];
    return fs.readdirSync(src).map((f) => ({ label: `skill ${skill}`, src: path.join(src, f), dest: path.join(dest, f) }));
  });
}

/** The project's own linter (`.agents/` or `scripts/`), or undefined. */
const linterOf = (repo) => [path.join(repo, '.agents', 'lint-agents.js'), path.join(repo, 'scripts', 'lint-agents.js')].find((p) => fs.existsSync(p));

/** Every copy a project has: linter, skills and the guards it installed. */
function projectCopies(repo) {
  const linter = linterOf(repo);
  const guards = path.join(repo, '.agents', 'guards');
  return [
    ...(linter ? [{ label: path.relative(repo, linter).replace(/\\/g, '/'), src: path.join(TEMPLATES, 'lint-agents.js'), dest: linter }] : []),
    ...skillCopies(path.join(repo, '.agents', 'skills')),
    ...fs.readdirSync(path.join(TEMPLATES, 'guards')).filter((g) => fs.existsSync(path.join(guards, g)))
      .map((g) => ({ label: `guard ${g}`, src: path.join(TEMPLATES, 'guards', g), dest: path.join(guards, g) })),
  ];
}

/** The folders of `base`, except the framework: { name, repo, acf }. */
function repositories(base) {
  return fs.readdirSync(base).sort().map((name) => ({ name, repo: path.join(base, name) }))
    .filter(({ repo }) => fs.statSync(repo, { throwIfNoEntry: false })?.isDirectory() && path.resolve(repo) !== path.resolve(FRAMEWORK))
    .map((r) => ({ ...r, acf: fs.existsSync(path.join(r.repo, '.agents', 'AGENTS.md')) }));
}

module.exports = { FRAMEWORK, TEMPLATES, LEGACY, GLOBAL_SKILLS, read, same, skillCopies, linterOf, projectCopies, repositories };
