# Changelog

All notable changes to the Agents Context Framework templates. Versions follow [Semantic Versioning](https://semver.org/): a **major** bump means a project built from an older template needs attention when upgrading.

Each project records the template version it came from in the header of `.agents/AGENTS.md` (`ACF template: vX.Y.Z`). To upgrade, read every entry above that version.

## [2.3.1] — 2026-12-14

### Added
- `request-monitor` reads pt-BR queues: `- **Situação:**` and Portuguese statuses (`em triagem`, `concluído em`, `recusado`, `passou parcialmente`, `bloqueado`…) are reported as the English ones; the skill has the equivalence table. 1 test (works under the `C`, `C.UTF-8` and `pt_BR.UTF-8` locales).

## [2.3.0] — 2026-12-14

### Added
- `AGENTS.md` §0 (every project): `[R-START]`, `[R-SKILL-MANUAL]`, `[R-ASK]`, `[R-READ]`, `[R-REQOUT]`, `[R-BACKLOG]`, `[R-CHECKLIST]`, `[R-COMMITOK]`, `[R-PRIVATE]`.
- §0.2 QA: `[R-TRIAGE]`, `[R-LOCK]`, `[R-SCRATCH]`, `[R-TIMELESS]`, `[R-DATA]`, `[R-ARTIFACT]`, `[R-FINDING]` (replaces the defect row), `[R-COVERAGE]`, `[R-TEST-ID]`, `[R-WHO]`.
- §0.3 DEV: `[R-REALENV]`, `[R-ENV]`, `[R-VERSION]`, `[R-UISTD]`, `[R-QACHECK]`, `[R-HANDOFF]`.
- Rules taken from what the six production projects already enforce in their own §0.
- `request-monitor` skill (legacy pt-BR name `monitor-pedidos`) with `watch-queues.sh`: watches cross-repository request queues, handles what needs no operator decision, writes the `Ack`, renews until stopped. 3 tests.
- `AGENTS.md` §6.4 `request-monitor` (cold) with the queue table. New placeholders: `{{QUEUE_IN_FROM}}`, `{{QUEUE_IN_PREFIXES}}`, `{{QUEUE_OUT_TO}}`, `{{QUEUE_OUT_FILE}}`, `{{QUEUE_OUT_PREFIXES}}`, `{{QUEUE_AUTO}}`, `{{QUEUE_ASK}}`.
- README: "Multi-repository request queues" section (how it works, when to use it, why).

### Upgrading from 2.2.x
- Merge the new §0 rows into the project's §0/§0.2/§0.3 (skip the ones the project already has under another anchor).
- Projects with request queues: copy `skills/request-monitor/` and fill §6.4; without queues, delete §6.4.

## [2.2.0] — 2026-12-14

### Added
- `AGENTS.md` §0.2 `[R-CHECK-QA]` and §0.3 `[R-CHECK-DEV]`: the always-check rules of each profile, in `<!-- QA -->` / `<!-- DEV -->` blocks next to the common §0. New anchors: QA `[R-REAL]`, `[R-SCOPE]`; DEV `[R-TDD]`, `[R-GATES]`, `[R-CONTRACT]`, `[R-SEC]`, `[R-TESTID]`. New placeholder: `{{DEV_GATES}}`.
- `[R-QUEUE]` (§0 and `[R-SYNC]`) and an optional `ROADMAP.md` §6 for request queues between repositories: only open requests stay in `ROADMAP.md`, read by `Grep` on the status; the requester acknowledges a closed request (`- **Ack:** YYYY-MM-DD`), then the queue owner moves it to `LOGS.md` §1 as 1 line.
- Lint: `LOGS.md` §1/§2 entries must start with a date and be newest first; a §2 entry has at most 3 lines; a backlog item delivered in `LOGS.md` §2 must not remain in the `ROADMAP.md` backlog table (partial deliveries and sub-items are ignored). 7 new tests (18).
- `LOGS.md`: "what goes where" note (§1 events and closed requests, §2 delivered backlog items only, §3 undated history).

### Changed
- `AGENTS.md` §6.2 (`update-context`) and §6.3 (`pre-commit`) moved to the cold part: only their skill reads them (`Grep '^### 6.2'` / `'^### 6.3'`). The `update-context` and `pre-commit` skills say so.
- Lint line ceiling: 600 characters in `ROADMAP.md` and `LOGS.md` (Grep returns whole lines), 1000 in the other files.
- `[R-ONLY]` row in §0 keeps only "never commit an isolation mark"; the sign-off flow moved to the QA profile.

### Upgrading from 2.1.x
- Add §0.2 and/or §0.3 (keep the profile that applies; merge with rows the project already has), the `[R-QUEUE]` row and the `[R-SYNC]`/`[R-DOC]` lines; move §6.2/§6.3 below the marker and add their Map row.
- Copy the new `lint-agents.js` and the skills. Run the lint: fix undated or misordered `LOGS.md` entries (undated history → §3), split §2 entries over 3 lines, remove delivered items from the backlog table and split lines over 600 characters in `ROADMAP.md`/`LOGS.md`.
- Projects with request queues: move closed requests to `LOGS.md` §1 (1 line each) and read the queues by `Grep` on the status.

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
