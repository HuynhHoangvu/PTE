import { Question, QuestionType as T } from '../questions/question.entity';
import { needsAi } from './rubric';
import { hasAnswerKey } from './objective';

type Item = Pick<Question, 'type' | 'code' | 'content' | 'title' | 'audioUrl' | 'imageUrl' | 'options' | 'correctAnswer'>;

const NEEDS_TEXT = new Set<T>([
  T.SPEAKING_READ_ALOUD, T.SPEAKING_RESPOND_TO_SITUATION, T.WRITING_SUMMARIZE_WRITTEN_TEXT, T.WRITING_ESSAY, T.LISTENING_HIGHLIGHT_INCORRECT_WORD,
]);
const NEEDS_CHOICES = new Set<T>([
  T.READING_MCQ_MULTIPLE_ANSWER, T.READING_MCQ_SINGLE_ANSWER, T.READING_RE_ORDER_PARAGRAPH, T.LISTENING_MCQ_MULTIPLE_ANSWER,
  T.LISTENING_MCQ_SINGLE_ANSWER, T.LISTENING_HIGHLIGHT_CORRECT_SUMMARY, T.LISTENING_SELECT_MISSING_WORD,
]);
const HEARD = new Set<T>([
  T.SPEAKING_REPEAT_SENTENCE, T.SPEAKING_RETELL_LECTURE, T.SPEAKING_ANSWER_SHORT_QUESTION, T.SPEAKING_SUMMARISE_GROUP_DISCUSSION,
]);
const HAS_BLANKS = new Set<T>([T.READING_FIB_R, T.READING_FIB_R_W, T.LISTENING_FIB_L]);

const isSegments = (v: any): v is { text?: string; isBlank: boolean; options?: string[] }[] =>
  Array.isArray(v) && typeof v[0] === 'object' && v[0] !== null && 'isBlank' in v[0];
const parse = (text: string) => {
  try { return JSON.parse(text); } catch { return null; }
};

export type Problem = 'audio' | 'image' | 'content' | 'options' | 'answer';

/** What stops an item from being shown or marked. An item with any problem is left out of mock tests. */
export function itemProblems(q: Item): Problem[] {
  const out: Problem[] = [];
  if ((q.type.startsWith('LISTENING_') || HEARD.has(q.type)) && !q.audioUrl) out.push('audio');
  if (q.type === T.SPEAKING_DESCRIBE_IMAGE && !q.imageUrl) out.push('image');
  if (NEEDS_TEXT.has(q.type) && !q.content?.trim()) out.push('content');
  if (NEEDS_CHOICES.has(q.type) && !(Array.isArray(q.options) && q.options.length > 1)) out.push('options');
  if (HAS_BLANKS.has(q.type) && !isSegments(q.options) && !isSegments(parse(q.content)) && !/__\d+__/.test(q.content || '')) out.push('content');
  if (!needsAi(q.type) && !hasAnswerKey(q)) out.push('answer');
  return out;
}

/** The part of a question a learner may see during a mock test: no key, no sample, no text of what is heard. */
export function examView(q: Question) {
  const heardOnly = HEARD.has(q.type) || q.type === T.LISTENING_DICTATION || q.type === T.LISTENING_SUMMARIZE_SPOKEN_TEXT;
  const hide = (v: any) => (isSegments(v) ? v.map((s) => (s.isBlank ? { isBlank: true, text: '', ...(s.options && { options: s.options }) } : s)) : v);
  const segments = parse(q.content);
  return {
    id: q.id, code: q.code, skill: q.skill, type: q.type, level: q.level,
    title: heardOnly ? null : q.title,
    content: heardOnly ? null : isSegments(segments) ? JSON.stringify(hide(segments)) : q.content,
    options: hide(q.options),
    audioUrl: q.audioUrl, imageUrl: q.imageUrl,
    prepTime: q.prepTime, responseTime: q.responseTime, minWords: q.minWords, maxWords: q.maxWords,
  };
}
