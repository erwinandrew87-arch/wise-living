import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { openDatabase, seedDemoData } from '../src/db.js';
import { createAppHandler } from '../src/server.js';
import { IPC_ITEMS, IPC_VERSION, scoreLoc, scoreNatural, scoreIq, scoreEq, scoreDass } from '../src/scoring.js';

test('Scoring engine validates Natural (DISC 28 + LOC 24), LOC, IQ, EQ, and DASS-21 accurately', () => {
  assert.deepEqual(
    Object.values(IPC_ITEMS).flat().sort((a, b) => a - b),
    Array.from({ length: 24 }, (_, i) => i + 1)
  );
  for (const n of [1, 2, 3, 4]) {
    const res = scoreLoc(Array(24).fill(n));
    assert.deepEqual([res.iScore, res.pScore, res.cScore], [9 * n, 8 * n, 7 * n]);
  }
  const tie = Array(24).fill(1);
  tie[3] = 2;
  tie[5] = 3;
  assert.deepEqual(scoreLoc(tie).dominant, ['I', 'P', 'C']);
  assert.throws(() => scoreLoc(Array(20).fill(1)));

  const eq = scoreEq(Array(20).fill(3));
  assert.equal(eq.total, 60);
  assert.equal(eq.scores.length, 5);

  const iq = scoreIq(Array(32).fill('B'));
  assert.ok(iq.total >= 15);
  assert.ok(iq.category.length > 0);

  const dass = scoreDass(Array(21).fill(0));
  assert.deepEqual(
    dass.scores.map((s) => s.level),
    ['Normal', 'Normal', 'Normal']
  );

  // Unified Natural test (DISC 28 + LOC 24): equal LOC answers=3 yields fair Mean=3.00 -> campuran
  const discInputs = Array(28).fill(2);
  // Make DISC_I (indices 1,5,9,13,17,21) highest=4 and A26 (index 25) reverse=1 (-> 4)
  for (const idx of [1, 5, 9, 13, 17, 21]) discInputs[idx] = 4;
  discInputs[25] = 1;
  // Make A25, A27, A28 reverse=4 (-> 1)
  discInputs[24] = 4;
  discInputs[26] = 4;
  discInputs[27] = 4;
  const nat = scoreNatural(discInputs, Array(24).fill(3));
  assert.equal(nat.disc.scores[0].key, 'DISC_I');
  assert.equal(nat.disc.scores[0].raw, 28);
  assert.equal(nat.disc.scores[0].mean, 4);
  assert.equal(nat.loc.dominant, 'campuran');
  assert.deepEqual(
    nat.loc.scores.map((s) => s.mean),
    [3, 3, 3]
  );
  assert.ok(nat.interpretation.combinationSummary.length > 30);
  assert.ok(nat.interpretation.growthAdvice.length > 30);
});

test('End-to-end API auth, isolation, RBAC, assessments, journey, and static assets', async () => {
  const db = openDatabase(':memory:');
  seedDemoData(db);
  const server = http.createServer(createAppHandler(db));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function req(path, body, cookie = '') {
    const headers = { origin: baseUrl };
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(baseUrl + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Non-JSON static asset
    }
    return { status: res.status, headers: res.headers, json, text };
  }

  try {
    // 1. Static assets & metadata
    const homePage = await req('/');
    assert.equal(homePage.status, 200);
    assert.ok(homePage.text.includes('Wise Living'));
    const meta = await req('/api/meta');
    assert.equal(meta.status, 200);
    assert.equal(meta.json.modules.length, 5);
    assert.equal(meta.json.discQuestions.length, 28);
    assert.equal(meta.json.locQuestions.length, 24);

    // 2. Unauthenticated access blocked; seeded login works by both username and email
    assert.equal((await req('/api/report')).status, 401);
    assert.equal((await req('/api/auth/login', { username: 'peserta@wiseliving.id', password: 'peserta123' })).status, 200);
    assert.equal((await req('/api/auth/login', { username: 'peserta', password: 'peserta123' })).status, 200);

    // 3. Register two trial participants
    const regA = await req('/api/auth/register-trial', {
      name: 'Tester A',
      email: 'a@example.test',
      username: 'testera',
      password: 'password123'
    });
    assert.equal(regA.status, 200);
    const cookieA = regA.headers.get('set-cookie').split(';')[0];

    const regB = await req('/api/auth/register-trial', {
      name: 'Tester B',
      email: 'b@example.test',
      username: 'testerb',
      password: 'password123'
    });
    assert.equal(regB.status, 200);
    const cookieB = regB.headers.get('set-cookie').split(';')[0];

    // 4. Participant cannot access admin endpoints
    assert.equal((await req('/api/admin/users', undefined, cookieA)).status, 403);

    // 5. Submit Natural (52 items), LOC & EQ assessments for A
    const natRes = await req(
      '/api/results',
      { id: crypto.randomUUID(), kind: 'natural', answers: { disc: Array(28).fill(3), loc: Array(24).fill(3) } },
      cookieA
    );
    assert.equal(natRes.status, 200);
    assert.equal(natRes.json.disc.scores.length, 4);
    assert.ok(natRes.json.interpretation.combinationSummary);

    const locRes = await req('/api/attempts', { answers: Array(24).fill(3), version: IPC_VERSION }, cookieA);
    assert.equal(locRes.status, 200);
    assert.equal(locRes.json.iScore, 27);

    const eqRes = await req('/api/results', { id: crypto.randomUUID(), kind: 'eq', answers: Array(20).fill(4) }, cookieA);
    assert.equal(eqRes.status, 200);
    assert.equal(eqRes.json.total, 80);

    // 6. Goals, daily check-ins, and Help Center isolation
    const goal = await req(
      '/api/journey/goals',
      { title: 'Latihan refleksi', reason: 'Kesadaran diri', steps: '5 menit tiap malam', measure: '5 hari', due: '2026-12-30' },
      cookieA
    );
    assert.equal(goal.status, 200);

    const dailyId = crypto.randomUUID();
    const dailyPayload = { id: dailyId, day: '2026-12-14', mood: 4, goalId: goal.json.id, action: 'Selesai refleksi', shared: true };
    assert.equal((await req('/api/journey/daily', dailyPayload, cookieA)).status, 200);
    // Idempotency retry
    assert.equal((await req('/api/journey/daily', dailyPayload, cookieA)).status, 200);

    const sup = await req('/api/support', { topic: 'Diskusi EQ', body: 'Mohon arahan', shareMapping: true }, cookieA);
    assert.equal(sup.status, 200);

    // Tester B cannot read A's support case or journey
    assert.equal((await req(`/api/support/case?id=${sup.json.id}`, undefined, cookieB)).status, 404);
    assert.equal((await req('/api/journey', undefined, cookieB)).json.daily.length, 0);

    // 7. Demo counselor login can read shared context and reply
    const demoKonselor = await req('/api/auth/demo', { role: 'konselor' });
    assert.equal(demoKonselor.status, 200);
    const cookieK = demoKonselor.headers.get('set-cookie').split(';')[0];

    const sharedCase = await req(`/api/support/case?id=${sup.json.id}`, undefined, cookieK);
    assert.equal(sharedCase.status, 200);
    assert.equal(sharedCase.json.shared.rows.length, 3);
    assert.equal(sharedCase.json.shared.daily.length, 1);

    assert.equal((await req(`/api/support/case?id=${sup.json.id}`, { body: 'Semangat berproses!' }, cookieK)).status, 200);

    // 8. Summary generation works locally even without OpenAI key
    const sum = await req('/api/report/summary', {}, cookieA);
    assert.equal(sum.status, 200);
    assert.ok(sum.json.summary.includes('Kecerdasan Emosional'));
  } finally {
    server.close();
  }
});
