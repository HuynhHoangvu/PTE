import 'reflect-metadata';
import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import { QuestionType as T } from '../src/questions/question.entity';
import { hasAnswerKey, MissingAnswerKeyError, scoreObjective } from '../src/scoring/objective';
import { examView, itemProblems } from '../src/scoring/readiness';
import { estimate, needsAi, RULES, totalTraits } from '../src/scoring/rubric';
import { formScore, quoteIsReal, readAloudContent, repeatSentenceContent, sentenceCount, shortAnswerMatches } from '../src/scoring/text';

const text = (n: number, end = '.') => Array.from({ length: n }, (_, i) => `word${i}`).join(' ') + end;
const item = (type: T, correctAnswer: any, extra: Record<string, any> = {}) => ({ type, code: 'X1', correctAnswer, content: null, title: null, ...extra }) as any;

test('form limits', () => {
  const table: [T, number, number][] = [
    [T.WRITING_SUMMARIZE_WRITTEN_TEXT, 4, 0], [T.WRITING_SUMMARIZE_WRITTEN_TEXT, 5, 1], [T.WRITING_SUMMARIZE_WRITTEN_TEXT, 75, 1], [T.WRITING_SUMMARIZE_WRITTEN_TEXT, 76, 0],
    [T.WRITING_ESSAY, 119, 0], [T.WRITING_ESSAY, 120, 1], [T.WRITING_ESSAY, 199, 1], [T.WRITING_ESSAY, 200, 2], [T.WRITING_ESSAY, 300, 2], [T.WRITING_ESSAY, 301, 1], [T.WRITING_ESSAY, 380, 1], [T.WRITING_ESSAY, 381, 0],
    [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 39, 0], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 40, 1], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 49, 1], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 50, 2], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 70, 2], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 71, 1], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 100, 1], [T.LISTENING_SUMMARIZE_SPOKEN_TEXT, 101, 0],
  ];
  for (const [type, n, want] of table) assert.equal(formScore(type, text(n)), want, `${type} ${n} words`);
  assert.equal(formScore(T.WRITING_SUMMARIZE_WRITTEN_TEXT, 'This is one sentence. This is another.'), 0);
  assert.equal(formScore(T.WRITING_ESSAY, text(250).toUpperCase()), 0);
  assert.equal(formScore(T.WRITING_ESSAY, text(250, '')), 0);
  assert.equal(sentenceCount('Costs rose by 3.5 percent, e.g. in the U.S. market.'), 1);
});

test('content or form at zero makes the item zero', () => {
  const essay = { content: 6, form: 2, structure: 6, grammar: 2, linguistic: 6, vocabulary: 2, spelling: 2 };
  assert.equal(totalTraits(T.WRITING_ESSAY, essay).totalScore, 26);
  assert.equal(totalTraits(T.WRITING_ESSAY, { ...essay, content: 0 }).totalScore, 0);
  assert.equal(totalTraits(T.WRITING_ESSAY, { ...essay, form: 0 }).totalScore, 0);
  assert.equal(totalTraits(T.SPEAKING_READ_ALOUD, { content: 0, pronunciation: 5, fluency: 5 }).totalScore, 0);
  assert.equal(totalTraits(T.SPEAKING_REPEAT_SENTENCE, { content: 9, pronunciation: 9, fluency: NaN }).totalScore, 8, 'clamped to 3 + 5 + 0');
});

test('maximum per task', () => {
  const max = (type: T) => Object.values(RULES[type].traits).reduce((a, b) => a + b, 0);
  assert.deepEqual([T.SPEAKING_READ_ALOUD, T.SPEAKING_REPEAT_SENTENCE, T.SPEAKING_DESCRIBE_IMAGE, T.WRITING_SUMMARIZE_WRITTEN_TEXT, T.WRITING_ESSAY, T.LISTENING_SUMMARIZE_SPOKEN_TEXT].map(max), [15, 13, 16, 9, 26, 12]);
  assert.equal(needsAi(T.LISTENING_DICTATION), false);
});

test('choices: +1 and -1, never below zero', () => {
  const q = item(T.READING_MCQ_MULTIPLE_ANSWER, ['A', 'C', 'D']);
  const points = (selectedAnswers: any) => scoreObjective(q, { selectedAnswers }).totalScore;
  assert.deepEqual([points(['A', 'C']), points(['A', 'C', 'B']), points(['B', 'E']), points([]), points(['A', 'A'])], [2, 1, 0, 0, 1]);
  assert.equal(scoreObjective(item(T.LISTENING_MCQ_SINGLE_ANSWER, { label: 'B', transcript: '...' }), { selectedAnswers: 'B' }).totalScore, 1);
});

test('re-order counts adjacent pairs', () => {
  const q = item(T.READING_RE_ORDER_PARAGRAPH, ['A', 'B', 'C', 'D']);
  const points = (o: string[]) => scoreObjective(q, { selectedAnswers: o }).totalScore;
  assert.deepEqual([points(['A', 'B', 'C', 'D']), points(['D', 'A', 'B', 'C']), points(['B', 'A', 'D', 'C']), points(['A', 'B'])], [3, 2, 0, 1]);
});

test('highlight incorrect words accepts words and text positions', () => {
  const q = item(T.LISTENING_HIGHLIGHT_INCORRECT_WORD, ['prize', 'input'], { content: 'In terms of the prize, of industrial input here.' });
  assert.equal(scoreObjective(q, { selectedAnswers: ['prize,', 'input'] }).totalScore, 2);
  assert.equal(scoreObjective(q, { selectedAnswers: [8, 14] }).totalScore, 2);
  assert.equal(scoreObjective(q, { selectedAnswers: [8, 0] }).totalScore, 0);
});

test('blanks and dictation', () => {
  const fib = item(T.LISTENING_FIB_L, ['causal', 'linked']);
  assert.equal(scoreObjective(fib, { selectedAnswers: { 1: ' Causal ', 2: 'link' } }).totalScore, 1);
  const wfd = item(T.LISTENING_DICTATION, { transcript: 'The cat saw the dog.' });
  assert.equal(scoreObjective(wfd, { textAnswer: 'the cat saw a dog' }).totalScore, 4, 'one "the" is missing');
});

test('an item without a key is refused, not marked zero', () => {
  const q = item(T.LISTENING_MCQ_SINGLE_ANSWER, { transcript: 'only the transcript' });
  assert.equal(hasAnswerKey(q), false);
  assert.throws(() => scoreObjective(q, { selectedAnswers: 'A' }), MissingAnswerKeyError);
  assert.deepEqual(itemProblems({ ...q, options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }] }), ['audio', 'answer']);
});

test('spoken content', () => {
  const s = 'Most zoo directors have advanced degrees in an applicable field';
  assert.equal(repeatSentenceContent(s, `um ${s}`).content, 3);
  assert.equal(repeatSentenceContent(s, 'most zoo directors have advanced degrees').content, 2);
  assert.equal(repeatSentenceContent(s, 'most zoo directors').content, 1);
  assert.equal(repeatSentenceContent(s, 'I do not know').content, 0);
  assert.equal(readAloudContent('one two three four', 'one two three four').content, 5);
  assert.equal(readAloudContent('one two three four', 'one two four').errors, 1);
  assert.equal(readAloudContent('The colour of 3 cats', 'the color of three cats').errors, 0);
  assert.equal(shortAnswerMatches("it's a thermometer", ['thermometer']), true);
  assert.equal(shortAnswerMatches('category', ['cat']), false);
});

test('evidence must come from the learner', () => {
  assert.equal(quoteIsReal('the graph shows', 'So, the the graph shows a rise'), true);
  assert.equal(quoteIsReal('the graph declines', 'So the graph shows a rise'), false);
});

test('estimate stays within 10 to 90 and ignores volume', () => {
  assert.equal(estimate([]).overall, null);
  assert.equal(estimate([{ type: T.SPEAKING_READ_ALOUD, ratio: 1 }]).overall, 90);
  assert.equal(estimate([{ type: T.SPEAKING_READ_ALOUD, ratio: 0 }]).speaking, 10);
  assert.equal(estimate([{ type: T.SPEAKING_READ_ALOUD, ratio: 1 }]).writing, null);
  const essay = { type: T.WRITING_ESSAY, ratio: 0.5 };
  const mcq = { type: T.READING_MCQ_SINGLE_ANSWER, ratio: 1 };
  assert.equal(estimate([essay, mcq]).overall, estimate([essay, ...Array(50).fill(mcq)]).overall);
});

test('the exam view carries no answers', () => {
  const secret = 'SECRET';
  const all = [
    item(T.LISTENING_DICTATION, { transcript: secret }, { title: secret, content: secret }),
    item(T.LISTENING_FIB_L, [secret], { content: JSON.stringify([{ text: 'a ', isBlank: false }, { text: secret, isBlank: true }]) }),
    item(T.READING_FIB_R_W, [secret], { options: [{ text: 'a ', isBlank: false }, { text: secret, isBlank: true, options: ['x', 'y'], answer: secret }] }),
    item(T.SPEAKING_RETELL_LECTURE, null, { content: secret, transcript: secret, suggestedAnswer: secret, tips: secret }),
  ];
  for (const q of all) assert.ok(!JSON.stringify(examView(q)).includes(secret), q.type);
});
