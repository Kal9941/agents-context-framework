# Changelog

All notable changes to the Agents Context Framework templates. Versions follow [Semantic Versioning](https://semver.org/): a **major** bump means a project built from an older template needs attention when upgrading.

Each project records the template version it came from in the header of `.agents/AGENTS.md` (`ACF template: vX.Y.Z`). To upgrade, read every entry above that version.

## [2.1.0] — 2026-12-11

### Added
- `AGENTS.md` §7 `[R-README]`: public README standard (title, badge order, summary line, fixed section order, Executive Summary columns, tone, author block, license line, privacy, sync triggers), with a Reading-map row and a pointer from `[R-SYNC]`. New placeholders: `{{OWNER}}`, `{{README_LANGUAGE}}`, `{{README_AUTHOR}}`.

### Upgrading from 2.0.x
- Optional: copy §7 into the project's `AGENTS.md` (cold part), add its Reading-map row and fill the three placeholders. Nothing else changes.

## [2.0.0] — 2026-12-10

### ⚠️ Breaking changes
- Framework translated to English: templates, skills and lint messages.
- Skills renamed: `inicia-contexto-projeto` → `init-project-context`, `atualiza-context` → `update-context` (`pre-commit` keeps its name).
- Hot marker `<!-- fim-quente -->` → `<!-- end-hot -->`; tag `[QUENTE]` → `[HOT]`; "## Mapa de leitura" → "## Reading map".
- Placeholders renamed to English (`{{PROJETO}}` → `{{PROJECT}}`, `{{DATA}}` → `{{DATE}}`, …).
- Anchors renamed: `[R-PLANO]` → `[R-PLAN]`, `[R-CAUSA]` → `[R-CAUSE]`, `[R-COMENT]` → `[R-COMMENT]`, `[R-QUEMEU]` → `[R-TOUCHED]`, `[F-CRIAR]` → `[F-CREATE]`, `[F-FALHA]` → `[F-FAIL]`, `[R-ARQ]` → `[R-ARCH]`, `[ROTA]` → `[ROUTE]`.
- DEV block `[R-ARCH]` renumbered from §3.3 to §3.7 (it collided with the QA `[R-MOCK]` §3.3).
- npm script `lint:docs` → `docs:lint`.

**Upgrade path:** existing pt-BR projects keep working without migration — the lint and the skills accept the legacy marker, tag, map heading, `[R-COMENT]` and the `NÃO COMMITAR ainda` / `pronto para commit` states. Migrate when convenient.

### Added
- `[R-ONLY]` (isolation/skip lifecycle, §1.6) and `[R-COUNT]` (canonical count, §1.8) in `AGENTS.md`, with the `{{ISOLATION_MARKS}}`, `{{SKIP_MARKS}}` and `{{COUNT_UNIT}}` placeholders.
- `ACF template` version in the `AGENTS.md` header and this changelog.
- Lint: folder argument and `--template` mode; counts `[HOT]` sections in the hot ceiling; flags `[HOT]` above the marker, duplicated section numbers (same level) and unfilled `{{PLACEHOLDER}}` values.
- Lint test suite (`npm test`) and a CI workflow running lint and tests on every push and PR.
- README: Session Skills section (what each skill does, how to use it), skill install step, production projects table.

### Changed
- Lint `MAX_LINE` lowered from 5000 to 1000 characters.
- File locks are optional, defined per project in `[R-SKILL]`; `ROADMAP.md` §4 is the default coordination.
- README: token figures replaced with values measured on the production projects; unmeasured claims removed.

## [1.0.0] — 2026-12-10

### Added
- Initial pt-BR templates (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`), the hot/cold pattern, the docs lint and the `inicia-contexto-projeto`, `atualiza-context` and `pre-commit` skills.
- History file renamed from `HISTORICO.md` to `LOGS.md`.
- First commit on 2026-11-06; tag `v1.0.0` marks the last pt-BR state (commit `7354ff4`).
