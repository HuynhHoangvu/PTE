import { Question, QuestionType as T } from '../questions/question.entity';
import { words } from './text';
import { ScoredTraits } from './rubric';

export type ObjectiveResult = ScoredTraits & { feedback: string };

/** The question has no usable answer key, so nobody can be marked on it. */
export class MissingAnswerKeyError extends Error {
  constructor(code: string) {
    super(`Question ${code} has no answer key`);
  }
}

type Keyed = Pick<Question, 'type' | 'code' | 'correctAnswer' | 'content' | 'title'>;

const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const token = (v: unknown) => norm(v).replace(/[^\p{L}\p{N}']/gu, '');

/** Reads the shapes the question bank really holds: "B", ["A","C"], ["A"], {label|answer: "B", transcript}. */
function labels(value: any): string[] {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.flatMap(labels);
  if (typeof value === 'object') return labels(value.label ?? value.answer ?? value.correct ?? value.correctAnswer ?? null);
  return [String(value).trim()];
}

function blanks(value: any): Record<string, string> {
  if (!value || typeof value !== 'object') return {};
  if (Array.isArray(value)) return Object.fromEntries(value.map((v, i) => [String(i + 1), String(v ?? '')]));
  return Object.fromEntries(
    Object.entries(value).filter(([k]) => k !== 'transcript').map(([k, v]) => [/^blank_\d+$/i.test(k) ? String(Number(k.slice(6)) + 1) : k, String(v ?? '')]),
  );
}

export function dictationReference(q: Pick<Question, 'correctAnswer' | 'content' | 'title'>): string {
  const ca = q.correctAnswer;
  return (typeof ca === 'string' ? ca : ca?.transcript) || q.content || q.title || '';
}

/** Whether the item can be marked at all. Used by scoring, by mock-test building and by the admin to-do list. */
export function hasAnswerKey(q: Keyed): boolean {
  switch (q.type) {
    case T.READING_FIB_R:
    case T.READING_FIB_R_W:
    case T.LISTENING_FIB_L:
      return Object.values(blanks(q.correctAnswer)).some((v) => v.trim());
    case T.LISTENING_DICTATION:
      return words(dictationReference(q)).length > 0;
    case T.READING_RE_ORDER_PARAGRAPH:
      return labels(q.correctAnswer).length > 1;
    default:
      return labels(q.correctAnswer).length > 0;
  }
}

function result(points: number, max: number, feedback: string, details?: Record<string, boolean>): ObjectiveResult {
  return { totalScore: points, maxScore: max, feedback, scoreBreakdown: { content: points, content_max: max, ...(details && { details }) } };
}

/** +1 for each right choice, -1 for each wrong one, never below 0. */
function plusMinus(chosen: string[], key: string[]): number {
  const picked = new Set(chosen);
  const right = new Set(key);
  let points = 0;
  for (const c of picked) points += right.has(c) ? 1 : -1;
  return Math.max(0, points);
}

export function scoreObjective(q: Keyed, answer: { selectedAnswers?: any; textAnswer?: string }): ObjectiveResult {
  if (!hasAnswerKey(q)) throw new MissingAnswerKeyError(q.code);
  const sel = answer.selectedAnswers ?? answer.textAnswer;

  switch (q.type) {
    case T.READING_MCQ_MULTIPLE_ANSWER:
    case T.LISTENING_MCQ_MULTIPLE_ANSWER: {
      const key = [...new Set(labels(q.correctAnswer))];
      const points = plusMinus(labels(sel), key);
      return result(points, key.length, `${points}/${key.length} điểm. Đáp án đúng: ${key.join(', ')}. Chọn sai bị trừ 1 điểm.`);
    }

    case T.LISTENING_HIGHLIGHT_INCORRECT_WORD: {
      const key = [...new Set(labels(q.correctAnswer).map(token).filter(Boolean))];
      // The exam screen sends positions in the text, the practice screen sends words.
      const shown = (q.content || '').split(/(\s+)/);
      const chosen = (Array.isArray(sel) ? sel : []).map((w) => token(typeof w === 'number' ? shown[w] : w)).filter(Boolean);
      const points = plusMinus(chosen, key);
      return result(points, key.length, `${points}/${key.length} điểm. Chọn nhầm từ đúng bị trừ 1 điểm.`);
    }

    case T.READING_MCQ_SINGLE_ANSWER:
    case T.LISTENING_MCQ_SINGLE_ANSWER:
    case T.LISTENING_HIGHLIGHT_CORRECT_SUMMARY:
    case T.LISTENING_SELECT_MISSING_WORD: {
      const key = labels(q.correctAnswer)[0];
      const ok = labels(sel)[0] === key;
      return result(ok ? 1 : 0, 1, ok ? 'Chính xác.' : `Chưa đúng. Đáp án: ${key}`);
    }

    case T.READING_RE_ORDER_PARAGRAPH: {
      const key = labels(q.correctAnswer);
      const order = labels(sel);
      let pairs = 0;
      for (let i = 0; i + 1 < order.length; i++) {
        const at = key.indexOf(order[i]);
        if (at >= 0 && at + 1 < key.length && key[at + 1] === order[i + 1]) pairs++;
      }
      return result(pairs, key.length - 1, `${pairs}/${key.length - 1} cặp kề nhau đúng. Thứ tự đúng: ${key.join(' → ')}`);
    }

    case T.READING_FIB_R:
    case T.READING_FIB_R_W:
    case T.LISTENING_FIB_L: {
      const key = blanks(q.correctAnswer);
      const given = blanks(sel);
      const details = Object.fromEntries(Object.entries(key).map(([k, v]) => [k, norm(v) !== '' && norm(given[k]) === norm(v)]));
      const points = Object.values(details).filter(Boolean).length;
      return result(points, Object.keys(key).length, `${points}/${Object.keys(key).length} ô đúng.`, details);
    }

    case T.LISTENING_DICTATION: {
      const key = words(dictationReference(q)).map(token);
      const left = new Map<string, number>();
      words(typeof sel === 'string' ? sel : '').map(token).forEach((w) => left.set(w, (left.get(w) ?? 0) + 1));
      let points = 0;
      for (const w of key) {
        if (!left.get(w)) continue;
        left.set(w, left.get(w) - 1);
        points++;
      }
      return result(points, key.length, `${points}/${key.length} words correct.`);
    }

    default:
      throw new Error(`${q.type} is not an objective task`);
  }
}
