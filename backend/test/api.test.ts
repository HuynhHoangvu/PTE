import * as assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { AiScoringService } from '../src/ai-scoring/ai-scoring.service';
import { QuestionType as T } from '../src/questions/question.entity';
import { UserRole } from '../src/users/user.entity';
import { startApp, until } from './app';

let t: Awaited<ReturnType<typeof startApp>>;
let learner: Awaited<ReturnType<typeof t.user>>;
let teacher: typeof learner;
let admin: typeof learner;
before(async () => {
  t = await startApp();
  learner = await t.user();
  teacher = await t.user(UserRole.TEACHER);
  admin = await t.user(UserRole.ADMIN);
});
after(() => t.app.close());

const id = '11111111-1111-4111-8111-111111111111';
const CONTENT = [
  ['GET', '/admin/dashboard'], ['GET', '/admin/questions'], ['GET', `/admin/questions/${id}`], ['GET', '/admin/questions/export'], ['POST', '/admin/questions/import'], ['POST', '/admin/questions'],
  ['PUT', `/admin/questions/${id}`], ['PATCH', `/admin/questions/${id}/archive`], ['GET', '/admin/mock-tests'], ['GET', `/admin/mock-tests/${id}`], ['GET', '/admin/mock-tests/draft'], ['POST', '/admin/mock-tests'],
  ['PUT', `/admin/mock-tests/${id}`], ['PATCH', `/admin/mock-tests/${id}/archive`], ['GET', '/admin/reviews'], ['GET', `/admin/reviews/${id}`], ['GET', `/admin/reviews/${id}/audio`],
  ['PATCH', `/admin/reviews/${id}`], ['POST', `/admin/reviews/${id}/rescore`], ['GET', '/admin/reviews/mocks'], ['GET', `/admin/reviews/mocks/${id}`],
];
const ADMIN_ONLY = [
  ['GET', '/admin/users'], ['GET', `/admin/users/${id}`], ['POST', '/admin/users'], ['PATCH', `/admin/users/${id}`], ['DELETE', `/admin/users/${id}`], ['POST', `/admin/users/${id}/credits`],
  ['GET', '/admin/billing/packs'], ['POST', '/admin/billing/packs'], ['PUT', `/admin/billing/packs/${id}`], ['GET', '/admin/billing/payments'], ['POST', `/admin/billing/payments/${id}/verify`],
  ['POST', `/admin/billing/payments/${id}/reject`], ['GET', '/admin/billing/ledger'], ['GET', '/admin/audit'],
];

test('every admin route refuses the wrong role', async () => {
  for (const [m, p] of [...CONTENT, ...ADMIN_ONLY]) assert.equal((await learner.call(m, p, m === 'GET' ? undefined : {})).status, 403, `learner ${m} ${p}`);
  for (const [m, p] of ADMIN_ONLY) assert.equal((await teacher.call(m, p, m === 'GET' ? undefined : {})).status, 403, `teacher ${m} ${p}`);
  for (const [m, p] of CONTENT) assert.notEqual((await teacher.call(m, p, m === 'GET' ? undefined : {})).status, 403, `teacher ${m} ${p}`);
  // The list above must stay complete.
  const router = t.app.getHttpAdapter().getInstance()._router.stack.filter((l: any) => l.route?.path.startsWith('/api/admin'));
  assert.equal(router.length, CONTENT.length + ADMIN_ONLY.length, 'new admin route: add it to this test');
});

test('old write routes for questions are gone', async () => {
  const q = await t.question(T.WRITING_ESSAY);
  for (const m of ['PATCH', 'DELETE']) assert.equal((await learner.call(m, `/questions/${q}`, {})).status, 404);
  assert.equal((await learner.call('POST', '/questions', {})).status, 404);
});

test('a learner cannot change role or credits through the profile', async () => {
  await learner.call('PATCH', '/users/profile', { fullName: 'New name', role: 'admin', scoringCredits: 999, plan: 'premium' });
  const [u] = await t.db.query('SELECT * FROM users WHERE id = $1', [learner.id]);
  assert.deepEqual([u.fullName, u.role, u.scoringCredits, u.plan], ['New name', 'user', 10, 'free']);
});

test('a locked account loses access at once', async () => {
  const u = await t.user();
  assert.equal((await u.call('GET', '/users/profile')).status, 200);
  await admin.call('PATCH', `/admin/users/${u.id}`, { isActive: false });
  assert.equal((await u.call('GET', '/users/profile')).status, 401);
});

test('an admin cannot lock or demote themselves', async () => {
  assert.equal((await admin.call('PATCH', `/admin/users/${admin.id}`, { isActive: false })).status, 400);
  assert.equal((await admin.call('PATCH', `/admin/users/${admin.id}`, { role: 'user' })).status, 400);
});

test('question form: clearing a field is saved, a key outside the choices is refused', async () => {
  const base = { code: 'MCQ-1', type: T.READING_MCQ_SINGLE_ANSWER, title: 'Which?', content: 'Text', tips: 'Tip', options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }] };
  assert.equal((await teacher.call('POST', '/admin/questions', { ...base, correctAnswer: 'C' })).status, 400);
  const saved = (await teacher.call('POST', '/admin/questions', { ...base, correctAnswer: 'B' })).body;
  assert.deepEqual([saved.skill, saved.problems], ['READING', []]);
  const cleared = (await teacher.call('PUT', `/admin/questions/${saved.id}`, { ...base, correctAnswer: 'B', tips: null })).body;
  assert.equal(cleared.tips, null);
  assert.equal((await teacher.call('POST', '/admin/questions', { ...base, correctAnswer: 'B' })).status, 409);
});

test('import reports each row and saves nothing while one is wrong', async () => {
  const rows = [
    { code: 'IMP-1', type: T.WRITING_ESSAY, content: 'Topic' },
    { code: 'IMP 2', type: 'NOPE', content: 'Topic' },
    { code: 'IMP-1', type: T.WRITING_ESSAY, content: 'Again' },
  ];
  const check = (await teacher.call('POST', '/admin/questions/import', { rows, dryRun: true })).body.report;
  assert.deepEqual(check.map((r: any) => r.action), ['create', 'error', 'error']);
  assert.equal((await teacher.call('POST', '/admin/questions/import', { rows, dryRun: false })).status, 400);
  assert.equal((await t.db.query(`SELECT COUNT(*)::int n FROM questions WHERE code LIKE 'IMP%'`))[0].n, 0);
  assert.equal((await teacher.call('POST', '/admin/questions/import', { rows: rows.slice(0, 1), dryRun: false })).body.saved, true);
});

test('archiving hides a question and keeps the attempts', async () => {
  const q = await t.question(T.READING_MCQ_SINGLE_ANSWER, { options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }], correctAnswer: 'A' });
  const a = (await learner.call('POST', '/attempts/text', { questionId: q, selectedAnswers: 'B' })).body;
  await teacher.call('PATCH', `/admin/questions/${q}/archive`, { archived: true });
  const list = (await learner.call('GET', `/questions?type=${T.READING_MCQ_SINGLE_ANSWER}&limit=100`)).body.data;
  assert.ok(!list.some((x: any) => x.id === q));
  assert.equal((await learner.call('GET', `/attempts/${a.id}`)).status, 200);
});

test('editing a mark needs a reason, applies the zero rule and keeps the AI original', async () => {
  t.app.get(AiScoringService).score = async () => ({
    totalScore: 9, maxScore: 9, scoreRatio: 1, scoreBreakdown: { content: 4, content_max: 4 }, feedback: 'ok', tutorTip: '', wordErrors: [], vocabSuggestions: [], evidence: { a: 1 }, scoredBy: 'ai', rubricVersion: 'x',
  }) as any;
  const u = await t.user();
  const a = (await u.call('POST', '/attempts/text', { questionId: await t.question(T.WRITING_SUMMARIZE_WRITTEN_TEXT), textAnswer: 'x' })).body;
  await until(() => u.call('GET', `/attempts/${a.id}/score`), (r) => r.body.status === 'SCORED');
  const traits = { content: 0, form: 1, grammar: 2, vocabulary: 2 };
  assert.equal((await teacher.call('PATCH', `/admin/reviews/${a.id}`, { traits, reason: '' })).status, 400);
  assert.equal((await teacher.call('PATCH', `/admin/reviews/${a.id}`, { traits: { ...traits, content: 7 }, reason: 'Lạc đề hoàn toàn' })).status, 400);
  const r = (await teacher.call('PATCH', `/admin/reviews/${a.id}`, { traits, reason: 'Lạc đề hoàn toàn' })).body;
  assert.deepEqual([r.totalScore, r.scoredBy, r.reviews[0].before.totalScore, r.reviews[0].before.scoredBy], [0, 'human', 9, 'ai']);
  assert.equal(r.audioData, undefined);
  const log = (await admin.call('GET', '/admin/audit')).body.data;
  assert.ok(log.some((l: any) => l.action === 'score.edit'));
});
