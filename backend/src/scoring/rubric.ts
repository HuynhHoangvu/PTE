import { QuestionType as T } from '../questions/question.entity';

/**
 * The only place that holds PTE marking rules.
 * Source: Pearson, PTE Academic Test Taker Score Guide (2026 text). See docs/scoring.md.
 */
export const RUBRIC_VERSION = 'pte-2026.1';

export type SkillKey = 'speaking' | 'writing' | 'reading' | 'listening';

export interface TypeRule {
  /** Communicative skills this task counts towards. */
  skills: SkillKey[];
  /** Items of this type in a real test, [min, max]. */
  count: [number, number];
  /** Trait maxima. Objective tasks have none: their maximum depends on the answer key. */
  traits?: Record<string, number>;
  /** Typical points of one item, used to weigh types against each other. Pearson does not publish real weights. */
  weight: number;
}

const speech = (content: number) => ({ content, pronunciation: 5, fluency: 5 });

export const RULES: Record<T, TypeRule> = {
  [T.SPEAKING_READ_ALOUD]: { skills: ['speaking'], count: [6, 7], traits: speech(5), weight: 15 },
  [T.SPEAKING_REPEAT_SENTENCE]: { skills: ['listening', 'speaking'], count: [10, 12], traits: speech(3), weight: 13 },
  [T.SPEAKING_DESCRIBE_IMAGE]: { skills: ['speaking'], count: [5, 6], traits: speech(6), weight: 16 },
  [T.SPEAKING_RETELL_LECTURE]: { skills: ['listening', 'speaking'], count: [2, 3], traits: speech(6), weight: 16 },
  [T.SPEAKING_ANSWER_SHORT_QUESTION]: { skills: ['listening'], count: [5, 6], traits: { vocabulary: 1 }, weight: 1 },
  [T.SPEAKING_SUMMARISE_GROUP_DISCUSSION]: { skills: ['listening', 'speaking'], count: [2, 3], traits: speech(6), weight: 16 },
  [T.SPEAKING_RESPOND_TO_SITUATION]: { skills: ['speaking'], count: [2, 3], traits: speech(6), weight: 16 },

  [T.WRITING_SUMMARIZE_WRITTEN_TEXT]: {
    skills: ['reading', 'writing'], count: [2, 2], traits: { content: 4, form: 1, grammar: 2, vocabulary: 2 }, weight: 9,
  },
  [T.WRITING_ESSAY]: {
    skills: ['writing'], count: [1, 1], weight: 26,
    traits: { content: 6, form: 2, structure: 6, grammar: 2, linguistic: 6, vocabulary: 2, spelling: 2 },
  },

  [T.READING_FIB_R_W]: { skills: ['reading'], count: [5, 6], weight: 5 },
  [T.READING_MCQ_MULTIPLE_ANSWER]: { skills: ['reading'], count: [2, 3], weight: 2 },
  [T.READING_RE_ORDER_PARAGRAPH]: { skills: ['reading'], count: [2, 3], weight: 3 },
  [T.READING_FIB_R]: { skills: ['reading'], count: [4, 5], weight: 4 },
  [T.READING_MCQ_SINGLE_ANSWER]: { skills: ['reading'], count: [2, 3], weight: 1 },

  [T.LISTENING_SUMMARIZE_SPOKEN_TEXT]: {
    skills: ['listening', 'writing'], count: [1, 1], traits: { content: 4, form: 2, grammar: 2, vocabulary: 2, spelling: 2 }, weight: 12,
  },
  [T.LISTENING_MCQ_MULTIPLE_ANSWER]: { skills: ['listening'], count: [2, 3], weight: 2 },
  [T.LISTENING_FIB_L]: { skills: ['listening'], count: [2, 3], weight: 5 },
  [T.LISTENING_HIGHLIGHT_CORRECT_SUMMARY]: { skills: ['listening', 'reading'], count: [2, 3], weight: 1 },
  [T.LISTENING_MCQ_SINGLE_ANSWER]: { skills: ['listening'], count: [2, 3], weight: 1 },
  [T.LISTENING_SELECT_MISSING_WORD]: { skills: ['listening'], count: [1, 2], weight: 1 },
  [T.LISTENING_HIGHLIGHT_INCORRECT_WORD]: { skills: ['listening', 'reading'], count: [2, 3], weight: 5 },
  [T.LISTENING_DICTATION]: { skills: ['listening', 'writing'], count: [3, 4], weight: 10 },
};

/** Tasks that need speech recognition or a language model. One scoring credit each. */
export const needsAi = (type: T): boolean => !!RULES[type]?.traits;

export interface ScoredTraits {
  totalScore: number;
  maxScore: number;
  scoreBreakdown: Record<string, any>;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Clamp each trait to its maximum and add up. Content 0 or form 0 makes the whole item 0,
 * because Pearson does not score the remaining traits in that case.
 */
export function totalTraits(type: T, raw: Record<string, number>): ScoredTraits {
  const traits = RULES[type].traits;
  if (!traits) throw new Error(`${type} has no trait rubric`);
  const value = (k: string) => round1(Math.min(traits[k], Math.max(0, Number(raw[k]) || 0)));
  const zeroed = ['content', 'form'].some((k) => k in traits && value(k) === 0);

  const scoreBreakdown: Record<string, any> = {};
  let totalScore = 0;
  let maxScore = 0;
  for (const [k, max] of Object.entries(traits)) {
    const v = zeroed ? 0 : value(k);
    scoreBreakdown[k] = v;
    scoreBreakdown[`${k}_max`] = max;
    totalScore += v;
    maxScore += max;
  }
  return { totalScore: round1(totalScore), maxScore, scoreBreakdown };
}

export interface ItemResult {
  type: T;
  /** Share of the item's points, 0 to 1. */
  ratio: number;
}

export interface Estimate {
  overall: number | null;
  speaking: number | null;
  writing: number | null;
  reading: number | null;
  listening: number | null;
}

/**
 * 10-90 estimate used by practice stats, mock tests, the leaderboard and the admin pages.
 * It is this app's own formula: Pearson does not publish how item points become a reported score.
 * Items of one type are averaged first, so practising one task many times does not drown the others.
 */
export function estimate(items: ItemResult[]): Estimate {
  const byType = new Map<T, number[]>();
  for (const { type, ratio } of items) {
    if (!RULES[type] || !Number.isFinite(ratio)) continue;
    byType.set(type, [...(byType.get(type) ?? []), Math.min(1, Math.max(0, ratio))]);
  }
  const scale = (skill?: SkillKey) => {
    let points = 0;
    let max = 0;
    for (const [type, ratios] of byType) {
      const rule = RULES[type];
      if (skill && !rule.skills.includes(skill)) continue;
      const weight = rule.weight * ((rule.count[0] + rule.count[1]) / 2);
      points += weight * (ratios.reduce((a, b) => a + b, 0) / ratios.length);
      max += weight;
    }
    return max ? Math.round(10 + 80 * (points / max)) : null;
  };
  return {
    overall: scale(),
    speaking: scale('speaking'),
    writing: scale('writing'),
    reading: scale('reading'),
    listening: scale('listening'),
  };
}
