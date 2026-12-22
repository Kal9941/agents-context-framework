const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPT = path.join(__dirname, '..', 'templates', 'skills', 'request-monitor', 'watch-queues.sh');
const hasBash = spawnSync('bash', ['-c', 'echo ok'], { encoding: 'utf8' }).stdout?.trim() === 'ok';

function roadmap(blocks) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-queue-'));
  const file = path.join(dir, 'ROADMAP.md');
  const body = blocks.map(([id, status]) => `- **ID:** \`${id}\`\n- **Request:** something\n- **Status:** ${status}`).join('\n');
  fs.writeFileSync(file, `# ROADMAP\n\n## 6. Queue\n### Requests\n${body}\n`);
  return file.replace(/\\/g, '/');
}

function once(...specs) {
  const r = spawnSync('bash', [SCRIPT, '--once', ...specs], { encoding: 'utf8' });
  return { code: r.status, out: (r.stdout + r.stderr).trim() };
}

test('lists only the IDs and statuses each spec asks for', { skip: !hasBash && 'bash not available' }, () => {
  const mine = roadmap([['B-001', 'done on 2026-12-12 (LOGS)'], ['Q-002', 'in triage (2026-12-14)'], ['Q-003', 'open']]);
  const theirs = roadmap([['T-007', 'passed on 2026-12-14: 4.10 green'], ['T-009', 'in triage'], ['T-010', 'failed: A-003']]);
  const r = once(`incoming|${mine}|B,Q|open,in-triage`, `results|${theirs}|T|passed,failed,blocked`);
  assert.strictEqual(r.code, 0, r.out);
  const lines = r.out.split('\n').sort();
  assert.deepStrictEqual(lines, ['incoming Q-002:in-triage', 'incoming Q-003:open', 'results T-007:passed', 'results T-010:failed']);
});

test('normalizes multi-word statuses and ignores missing files', { skip: !hasBash && 'bash not available' }, () => {
  const f = roadmap([['T-004', 'passed partially: items 1, 2'], ['T-005', 'refused: already planned']]);
  const r = once(`r|${f}|T|passed-partially,refused`, 'gone|/no/such/ROADMAP.md|X|open');
  assert.strictEqual(r.code, 0, r.out);
  assert.deepStrictEqual(r.out.split('\n').sort(), ['r T-004:passed-partially', 'r T-005:refused']);
});

test('rejects a malformed spec', { skip: !hasBash && 'bash not available' }, () => {
  const r = once('only-two|parts');
  assert.strictEqual(r.code, 2);
  assert.match(r.out, /spec must be/);
});

test('reads pt-BR queues (Situação, Portuguese statuses) as the English statuses', { skip: !hasBash && 'bash not available' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-fila-'));
  const file = path.join(dir, 'ROADMAP.md');
  const blocks = [['F-001', 'aberto'], ['F-002', 'em triagem (2026-12-14)'], ['F-003', 'concluído em 2026-12-12'],
    ['F-004', 'Recusado: já planejado'], ['T-001', 'passou parcialmente: itens 1, 2'], ['T-002', 'bloqueado: sem APK'], ['T-003', 'falhou: A-001']];
  fs.writeFileSync(file, blocks.map(([id, st]) => `- **ID:** \`${id}\`\n- **Situação:** ${st}`).join('\n') + '\n');
  const f = file.replace(/\\/g, '/');
  const r = once(`in|${f}|F|open,in-triage`, `done|${f}|F|done,refused`, `res|${f}|T|passed-partially,failed,blocked`);
  assert.strictEqual(r.code, 0, r.out);
  assert.deepStrictEqual(r.out.split('\n').sort(), ['done F-003:done', 'done F-004:refused', 'in F-001:open', 'in F-002:in-triage',
    'res T-001:passed-partially', 'res T-002:blocked', 'res T-003:failed']);
});

test('an acknowledged block is reported as acked, never again as its closing status', { skip: !hasBash && 'bash not available' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acf-ack-'));
  const file = path.join(dir, 'ROADMAP.md');
  fs.writeFileSync(file, [
    '## 6. Queue', '### Requests',
    '- **ID:** `B-001`', '- **Status:** done on 2026-12-14', '- **Ack:** 2026-12-14',
    '- **ID:** `B-002`', '- **Status:** done on 2026-12-18',
    '- **ID:** `B-003`', '- **Situação:** concluído em 2026-12-18', '- **Ack:** 2026-12-18 (app: adotado)',
    '## 7. Other', '- **Ack:** 2026-12-18 (outside any block)',
  ].join('\n') + '\n');
  const f = file.replace(/\\/g, '/');
  const r = once(`owner|${f}|B|open,in-triage,acked`, `requester|${f}|B|done,refused`);
  assert.strictEqual(r.code, 0, r.out);
  assert.deepStrictEqual(r.out.split('\n').sort(), ['owner B-001:acked', 'owner B-003:acked', 'requester B-002:done']);
});

test('only a dated Ack on a closed request is reported as acked', { skip: !hasBash && 'bash not available' }, () => {
  const f = roadmap([['B-001', 'open\n- **Ack:**'], ['B-002', 'done on 2026-12-18\n- **Ack:** (by the requester)'],
    ['B-003', 'blocked: no APK\n- **Ack:** 2026-12-18'], ['B-004', 'passed partially: 1\n- **Ack:** 2026-12-18']]);
  const r = once(`q|${f}|B|open,done,blocked,passed-partially,acked`);
  assert.strictEqual(r.code, 0, r.out);
  assert.deepStrictEqual(r.out.split('\n').sort(), ['q B-001:open', 'q B-002:done', 'q B-003:blocked', 'q B-004:acked']);
});
