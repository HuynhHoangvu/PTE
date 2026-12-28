import * as assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { AiScoringService } from '../src/ai-scoring/ai-scoring.service';
import { QuestionType as T } from '../src/questions/question.entity';
import { UserPlan, UserRole } from '../src/users/user.entity';
import { startApp, until } from './app';

let t: Awaited<ReturnType<typeof startApp>>;
let swt: string;
const good = { totalScore: 9, maxScore: 9, scoreRatio: 1, scoreBreakdown: { content: 4, content_max: 4 }, feedback: 'ok', tutorTip: '', wordErrors: [], vocabSuggestions: [], evidence: null, scoredBy: 'ai', rubricVersion: 'x' };

before(async () => {
  t = await startApp();
  swt = await t.question(T.WRITING_SUMMARIZE_WRITTEN_TEXT);
  // The model is replaced: the answer text says what it does.
  const ai = t.app.get(AiScoringService);
  const real = ai.score.bind(ai);
  ai.score = async (input) => {
    if (input.question.id !== swt) return real(input);
    const { textAnswer } = input;
    if (textAnswer === 'fail') throw new Error('model down');
    if (textAnswer === 'offline') return { ...good, scoredBy: 'offline', scoreRatio: null } as any;
    return good as any;
  };
});
after(() => t.app.close());

const credits = async (id: string) => (await t.db.query('SELECT "scoringCredits" c FROM users WHERE id = $1', [id]))[0].c;
const ledger = async (id: string) => (await t.db.query('SELECT COALESCE(SUM(delta), 0)::int s FROM credit_ledger WHERE "userId" = $1', [id]))[0].s;
const send = (u: any, textAnswer = 'fine') => u.call('POST', '/attempts/text', { questionId: swt, textAnswer });
const settled = (u: any, id: string) => until(() => u.call('GET', `/attempts/${id}/score`), (r: any) => r.body.status !== 'SCORING');

test('20 parallel answers on 10 credits: exactly 10 are accepted', async () => {
  const u = await t.user();
  const res = await Promise.all(Array.from({ length: 20 }, () => send(u)));
  assert.equal(res.filter((r) => r.status === 201).length, 10);
  const refused = res.filter((r) => r.status === 402);
  assert.equal(refused.length, 10);
  assert.equal(refused[0].body.code, 'NO_SCORING_CREDITS');
  assert.equal(await credits(u.id), 0);
  assert.equal(await ledger(u.id), -10);
  await until(() => t.db.query(`SELECT COUNT(*)::int n FROM attempts WHERE "userId" = $1 AND status = 'SCORED'`, [u.id]), (r) => r[0].n === 10);
});

test('streak and stats updates do not restore an old balance', async () => {
  const u = await t.user();
  for (let i = 0; i < 3; i++) await settled(u, (await send(u)).body.id);
  assert.equal(await credits(u.id), 7);
});

test('a failed run is refunded once, can be repeated, and is charged again', async () => {
  const u = await t.user();
  const { body } = await send(u, 'fail');
  assert.equal((await settled(u, body.id)).body.status, 'ERROR');
  assert.equal(await credits(u.id), 10);
  await t.db.query(`UPDATE attempts SET "textAnswer" = 'fine' WHERE id = $1`, [body.id]);
  await Promise.all([1, 2, 3].map(() => u.call('POST', `/attempts/${body.id}/score`)));
  assert.equal((await settled(u, body.id)).body.status, 'SCORED');
  assert.equal(await credits(u.id), 9, 'three clicks start one run');
  await u.call('POST', `/attempts/${body.id}/score`);
  assert.equal(await credits(u.id), 9, 'a finished answer is not charged again');
});

test('an offline estimate is free', async () => {
  const u = await t.user();
  await settled(u, (await send(u, 'offline')).body.id);
  await until(() => credits(u.id), (c) => c === 10);
});

test('answers marked by key are free', async () => {
  const u = await t.user();
  const q = await t.question(T.READING_MCQ_SINGLE_ANSWER, { options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }], correctAnswer: 'A' });
  const r = await u.call('POST', '/attempts/text', { questionId: q, selectedAnswers: 'A' });
  assert.deepEqual([r.body.totalScore, r.body.maxScore, await credits(u.id)], [1, 1, 10]);
  const noKey = await t.question(T.READING_MCQ_SINGLE_ANSWER, { options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }] });
  assert.equal((await u.call('POST', '/attempts/text', { questionId: noKey, selectedAnswers: 'A' })).status, 422);
});

test('staff and running premium are not charged, expired premium is', async () => {
  const day = 86_400_000;
  const teacher = await t.user(UserRole.TEACHER);
  const premium = await t.user(UserRole.USER, { plan: UserPlan.PREMIUM, premiumUntil: new Date(Date.now() + day) });
  const expired = await t.user(UserRole.USER, { plan: UserPlan.PREMIUM, premiumUntil: new Date(Date.now() - day) });
  for (const u of [teacher, premium, expired]) assert.equal((await send(u)).status, 201);
  assert.deepEqual([await credits(teacher.id), await credits(premium.id), await credits(expired.id)], [10, 10, 9]);
});

test('approving an order twice adds the credits once', async () => {
  const u = await t.user();
  const admin = await t.user(UserRole.ADMIN);
  const pack = (await admin.call('POST', '/admin/billing/packs', { name: 'Gói 50', credits: 50, amountVnd: 99000, isActive: true, sortOrder: 0 })).body;
  const order = (await u.call('POST', '/payments', { packId: pack.id })).body;
  assert.match(order.transferContent, /^PTE [2-9A-Z]{7}$/);
  await admin.call('PUT', `/admin/billing/packs/${pack.id}`, { name: 'Gói 50', credits: 1, amountVnd: 99000, isActive: false, sortOrder: 0 });
  const res = await Promise.all([1, 2].map(() => admin.call('POST', `/admin/billing/payments/${order.id}/verify`)));
  assert.deepEqual(res.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await credits(u.id), 60, 'the order keeps the credits it was made with');
});

test('an admin adjustment with the same request id applies once and cannot go below zero', async () => {
  const u = await t.user();
  const admin = await t.user(UserRole.ADMIN);
  const body = { delta: 5, note: 'Tặng thêm', requestId: '11111111-1111-4111-8111-111111111111' };
  await admin.call('POST', `/admin/users/${u.id}/credits`, body);
  await admin.call('POST', `/admin/users/${u.id}/credits`, body);
  assert.equal(await credits(u.id), 15);
  const low = await admin.call('POST', `/admin/users/${u.id}/credits`, { delta: -16, note: 'Trừ lại', requestId: '22222222-2222-4222-8222-222222222222' });
  assert.equal(low.status, 400);
  assert.equal(await credits(u.id), 15);
});

test('mock test: unanswered is zero, missing credits leave items waiting, buying more finishes them', async () => {
  const u = await t.user(UserRole.USER, { scoringCredits: 0 } as any);
  await t.db.query('UPDATE users SET "scoringCredits" = 0 WHERE id = $1', [u.id]);
  const options = [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }];
  const right = await t.question(T.READING_MCQ_SINGLE_ANSWER, { options, correctAnswer: 'A' });
  const blank = await t.question(T.READING_MCQ_SINGLE_ANSWER, { options, correctAnswer: 'A' });
  const noKey = await t.question(T.READING_MCQ_SINGLE_ANSWER, { options });
  const [{ id: test }] = await t.db.query(`INSERT INTO mock_tests (code, title, sections) VALUES ('M1', 'M1', $1) RETURNING id`,
    [JSON.stringify({ speaking: [], writing: [swt], reading: [right, blank, noKey], listening: [] })]);

  const start = (await u.call('POST', `/mock-tests/${test}/start`)).body;
  assert.deepEqual(start.questions.map((q: any) => q.id), [swt, right, blank], 'items without a key are not shown');
  assert.ok(!JSON.stringify(start.questions).includes('correctAnswer'));

  const id = start.attempt.id;
  const sent = await Promise.all([1, 2].map(() => u.call('POST', `/mock-tests/attempts/${id}/submit`, { answers: { [swt]: 'fine', [right]: 'A' } })));
  assert.deepEqual(sent.map((r) => r.status), [201, 201]);
  let r = (await u.call('GET', `/mock-tests/attempts/${id}`)).body;
  assert.equal(r.totalScore, null);
  assert.deepEqual([r.result.counts.unscored, r.result.counts.unanswered, r.result.counts.excluded], [1, 1, 1]);
  assert.equal(r.result.scores.reading, 50);
  assert.deepEqual(r.result.partialSkills.sort(), ['reading', 'writing']);

  await t.db.query('UPDATE users SET "scoringCredits" = 5 WHERE id = $1', [u.id]);
  await u.call('POST', `/mock-tests/attempts/${id}/score`);
  r = await until(async () => (await u.call('GET', `/mock-tests/attempts/${id}`)).body, (x) => x.totalScore !== null);
  assert.equal(r.result.complete, true);
  assert.equal(await credits(u.id), 4);
  assert.equal((await t.db.query('SELECT COUNT(*)::int n FROM attempts WHERE "mockAttemptId" = $1', [id]))[0].n, 2);
});
