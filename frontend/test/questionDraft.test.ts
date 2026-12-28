import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyDraft, toDraft, toDto } from '../src/admin/questionDraft.ts';

const stored = (q: any) => ({ code: 'X1', level: 'Medium', isTrending: false, isRepeated: false, prepTime: 0, responseTime: 40, ...q });
const roundTrip = (q: any) => toDto(toDraft(stored(q)));

test('dropdown blanks keep text, answers and choices', () => {
  const options = [{ isBlank: false, text: 'The ' }, { isBlank: true, options: ['dog', 'cat'] }, { isBlank: false, text: ' sat.' }];
  const d = toDraft(stored({ type: 'READING_FIB_R_W', options, correctAnswer: ['cat'] }));
  assert.equal(d.gapText, 'The [[cat|dog]] sat.');
  const out = toDto(d);
  assert.deepEqual(out.correctAnswer, ['cat']);
  assert.deepEqual([...out.options![1].options].sort(), ['cat', 'dog']);
});

test('drag blanks keep the extra words of the word bank', () => {
  const content = JSON.stringify([{ isBlank: false, text: 'A ' }, { isBlank: true, text: '' }, { isBlank: false, text: ' b.' }]);
  const out = roundTrip({ type: 'READING_FIB_R', content, options: ['red', 'blue'], correctAnswer: ['blue'] });
  assert.deepEqual(JSON.parse(out.content!), JSON.parse(content));
  assert.deepEqual([...out.options!].sort(), ['blue', 'red']);
  assert.deepEqual(out.correctAnswer, ['blue']);
});

test('numbered blanks are read in order', () => {
  const d = toDraft(stored({ type: 'LISTENING_FIB_L', content: 'a __1__ b __2__', correctAnswer: { 1: 'x', 2: 'y' } }));
  assert.equal(d.gapText, 'a [[x]] b [[y]]');
});

test('a new re-order item does not show its paragraphs in the right order', () => {
  const d = { ...emptyDraft('READING_RE_ORDER_PARAGRAPH'), code: 'RO1', choices: ['one', 'two', 'three'].map((text, i) => ({ label: 'ABC'[i], text })) };
  const out = toDto(d);
  assert.notDeepEqual(out.options!.map((o) => o.text), ['one', 'two', 'three']);
  const byLabel = (l: string) => out.options!.find((o) => o.label === l).text;
  assert.deepEqual(out.correctAnswer.map(byLabel), ['one', 'two', 'three']);
});

test('an unknown order stays without a key', () => {
  assert.equal(roundTrip({ type: 'READING_RE_ORDER_PARAGRAPH', options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }], correctAnswer: null }).correctAnswer, null);
});

test('the transcript of a choice item moves out of the answer key', () => {
  const out = roundTrip({ type: 'LISTENING_MCQ_SINGLE_ANSWER', options: [{ label: 'A', text: 'a' }, { label: 'B', text: 'b' }], correctAnswer: { transcript: 'words', label: 'B' } });
  assert.equal(out.transcript, 'words');
  assert.equal(out.correctAnswer, 'B');
});
