import type { Question, QuestionType } from '../types';

export interface Choice { label: string; text: string }

/** What the form edits. Answer keys are kept in the shape that is easiest to type, not the one the database stores. */
export interface QuestionDraft {
  code: string; type: QuestionType; title: string; content: string; transcript: string; suggestedAnswer: string; tips: string;
  audioUrl: string; imageUrl: string; level: Question['level']; isTrending: boolean; isRepeated: boolean; prepTime: number; responseTime: number;
  /** Multiple choice: the options. Re-order: the paragraphs in their correct order. */
  choices: Choice[];
  /** Multiple choice: labels of the right options. Incorrect words: the wrong words. */
  key: string[];
  /** Re-order: the stored item had no correct order, so the one shown is only a guess. */
  orderUnknown: boolean;
  /** Text with blanks: "The [[cat|dog|cow]] sat". The first word is the answer, the others are extra choices. */
  gapText: string;
  /** Reading blanks: extra words in the word bank. One per line. */
  distractors: string;
  /** Short question: accepted answers. Describe Image: key ideas. One per line. */
  lines: string;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const splitLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
export const nextLabel = (choices: Choice[]) => [...LETTERS].find((l) => !choices.some((c) => c.label === l)) ?? String(choices.length + 1);

const isSegments = (v: any): v is { text?: string; isBlank: boolean; options?: string[] }[] =>
  Array.isArray(v) && typeof v[0] === 'object' && v[0] !== null && 'isBlank' in v[0];
const parse = (s?: string | null) => { try { return JSON.parse(s ?? ''); } catch { return null; } };

/** Reads the key shapes found in the bank: "B", ["B"], {label: "B"}. */
export function answerLabels(v: any): string[] {
  if (v == null || v === '') return [];
  if (Array.isArray(v)) return v.flatMap(answerLabels);
  if (typeof v === 'object') return answerLabels(v.label ?? v.answer ?? null);
  return [String(v).trim()];
}

function blankAnswers(v: any): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (!v || typeof v !== 'object') return [];
  const number = (k: string) => Number(k.replace(/\D/g, ''));
  return Object.entries(v).filter(([k]) => k !== 'transcript').sort(([a], [b]) => number(a) - number(b)).map(([, x]) => String(x ?? ''));
}

function gapText(q: Question): string {
  const answers = blankAnswers(q.correctAnswer);
  const fromContent = parse(q.content);
  const segments = isSegments(q.options) ? q.options : isSegments(fromContent) ? fromContent : null;
  let i = 0;
  const gap = (options: string[] = []) => {
    const answer = answers[i++] ?? '';
    return `[[${[answer, ...options.filter((o) => o !== answer)].join('|')}]]`;
  };
  if (segments) return segments.map((s) => (s.isBlank ? gap(s.options) : s.text ?? '')).join('');
  const choices = (Array.isArray(q.options) ? q.options : []) as any[];
  const shared = q.type === 'READING_FIB_R_W' ? choices.filter((o) => typeof o === 'string') : [];
  return (q.content ?? '').replace(/__(\d+)__/g, () => gap(choices[i]?.choices ?? shared));
}

export function parseGaps(text: string): ({ text: string } | { answer: string; others: string[] })[] {
  return text.split(/(\[\[.*?\]\])/s).filter(Boolean).map((part) => {
    if (!/^\[\[.*\]\]$/s.test(part)) return { text: part };
    const [answer, ...others] = part.slice(2, -2).split('|').map((x) => x.trim());
    return { answer, others: others.filter(Boolean) };
  });
}

export const isBlanks = (t: QuestionType) => /_FIB_/.test(t);
export const isOrder = (t: QuestionType) => t === 'READING_RE_ORDER_PARAGRAPH';
export const isMultiple = (t: QuestionType) => /MCQ_MULTIPLE/.test(t);
export const isChoice = (t: QuestionType) => /MCQ|HIGHLIGHT_CORRECT|MISSING_WORD/.test(t);
export const isWrongWords = (t: QuestionType) => t === 'LISTENING_HIGHLIGHT_INCORRECT_WORD';
export const hasLines = (t: QuestionType) => t === 'SPEAKING_ANSWER_SHORT_QUESTION' || t === 'SPEAKING_DESCRIBE_IMAGE';

export const emptyDraft = (type: QuestionType): QuestionDraft => ({
  code: '', type, title: '', content: '', transcript: '', suggestedAnswer: '', tips: '', audioUrl: '', imageUrl: '', level: 'Medium',
  isTrending: false, isRepeated: false, prepTime: 25, responseTime: 40,
  choices: isChoice(type) || isOrder(type) ? [...'ABCD'].map((label) => ({ label, text: '' })) : [],
  key: [], orderUnknown: false, gapText: '', distractors: '', lines: '',
});

export function toDraft(q: Question): QuestionDraft {
  const labels = answerLabels(q.correctAnswer);
  let choices: Choice[] = isChoice(q.type) || isOrder(q.type) ? ((q.options ?? []) as Choice[]).map(({ label, text }) => ({ label, text })) : [];
  const ordered = labels.map((l) => choices.find((c) => c.label === l)).filter(Boolean) as Choice[];
  const orderKnown = ordered.length === choices.length;
  if (isOrder(q.type) && orderKnown) choices = ordered;
  const answers = isBlanks(q.type) ? blankAnswers(q.correctAnswer) : [];
  return {
    ...emptyDraft(q.type),
    code: q.code, title: q.title ?? '', content: isBlanks(q.type) ? '' : q.content ?? '',
    transcript: q.transcript || q.correctAnswer?.transcript || '', suggestedAnswer: q.suggestedAnswer ?? '', tips: q.tips ?? '',
    audioUrl: q.audioUrl ?? '', imageUrl: q.imageUrl ?? '', level: q.level, isTrending: q.isTrending, isRepeated: q.isRepeated,
    prepTime: q.prepTime, responseTime: q.responseTime,
    choices, key: isChoice(q.type) || isWrongWords(q.type) ? labels : [],
    orderUnknown: isOrder(q.type) && choices.length > 0 && !orderKnown,
    gapText: isBlanks(q.type) ? gapText(q) : '',
    distractors: q.type === 'READING_FIB_R' ? ((q.options ?? []) as any[]).flatMap((o) => (typeof o === 'string' ? [o] : o?.choices ?? [])).filter((o) => !answers.includes(o)).join('\n') : '',
    lines: hasLines(q.type) && Array.isArray(q.correctAnswer) ? q.correctAnswer.join('\n') : '',
  };
}

const orNull = (s: string) => s.trim() || null;

/** Fixed order for equal input, so saving twice does not move the options around. */
function shuffled<T>(items: T[], seed: string): T[] {
  const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  return items.map((x, i) => [hash(`${seed}/${i}/${JSON.stringify(x)}`), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}

export function toDto(d: QuestionDraft) {
  const base = {
    code: d.code.trim(), type: d.type, title: orNull(d.title), content: orNull(d.content), transcript: orNull(d.transcript),
    suggestedAnswer: orNull(d.suggestedAnswer), tips: orNull(d.tips), audioUrl: orNull(d.audioUrl), imageUrl: orNull(d.imageUrl),
    level: d.level, isTrending: d.isTrending, isRepeated: d.isRepeated, prepTime: d.prepTime, responseTime: d.responseTime,
    options: null as any[] | null, correctAnswer: null as any,
  };
  const choices = d.choices.filter((c) => c.text.trim());

  if (isChoice(d.type)) {
    const key = d.key.filter((k) => choices.some((c) => c.label === k));
    return { ...base, options: choices, correctAnswer: key.length ? (isMultiple(d.type) ? key : key[0]) : null };
  }
  if (isOrder(d.type)) {
    // Learners see paragraphs by label, so labels in reading order would give the answer away.
    const inOrder = choices.every((c, i) => c.label === [...choices].map((x) => x.label).sort()[i]);
    let labels = choices.map((c) => c.label);
    if (inOrder && choices.length > 1) {
      labels = shuffled(labels, d.code);
      if (labels.every((l, i) => l === choices[i].label)) labels = [...labels.slice(1), labels[0]];
    }
    const options = choices.map((c, i) => ({ label: labels[i], text: c.text.trim() }));
    return { ...base, options: [...options].sort((a, b) => a.label.localeCompare(b.label)), correctAnswer: d.orderUnknown ? null : labels };
  }
  if (isBlanks(d.type)) {
    const parts = parseGaps(d.gapText);
    const answers = parts.flatMap((p) => ('answer' in p ? [p.answer] : []));
    const segments = parts.map((p) => ('answer' in p
      ? { isBlank: true, text: '', ...(d.type === 'READING_FIB_R_W' && { options: shuffled([p.answer, ...p.others], p.answer) }) }
      : { isBlank: false, text: p.text }));
    const correctAnswer = answers.some(Boolean) ? answers : null;
    if (d.type === 'READING_FIB_R_W') return { ...base, content: null, options: segments, correctAnswer };
    const content = d.gapText.trim() ? JSON.stringify(segments) : null;
    return { ...base, content, options: d.type === 'READING_FIB_R' ? shuffled([...answers, ...splitLines(d.distractors)], d.code) : null, correctAnswer };
  }
  if (isWrongWords(d.type)) return { ...base, correctAnswer: d.key.length ? d.key : null };
  if (d.type === 'LISTENING_DICTATION') return { ...base, correctAnswer: base.transcript && { transcript: base.transcript } };
  if (hasLines(d.type)) return { ...base, correctAnswer: d.lines.trim() ? splitLines(d.lines) : null };
  return base;
}
