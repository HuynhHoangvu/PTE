import { QuestionType as T } from '../questions/question.entity';

export const words = (text: string): string[] => (text || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
export const wordCount = (text: string): number => words(text).length;

const isAllCaps = (t: string) => /[A-Z]/.test(t) && !/[a-z]/.test(t);

/** Counts ". ", "! " and "? " that end a sentence. Decimals, initials and common abbreviations do not. */
export function sentenceCount(text: string): number {
  const t = (text || '')
    .replace(/\b(?:e\.g|i\.e|etc|vs|dr|mr|mrs|ms|prof|st)\./gi, ' ')
    .replace(/\b(?:[A-Za-z]\.){2,}/g, ' ')
    .trim();
  return t.split(/[.!?]+(?=\s|$)/).filter((s) => wordCount(s) > 0).length;
}

/** Pearson's form trait. Counted here, never by the model. */
export function formScore(type: T, text: string): number {
  const n = wordCount(text);
  if (type === T.WRITING_SUMMARIZE_WRITTEN_TEXT) {
    return n >= 5 && n <= 75 && sentenceCount(text) === 1 && !isAllCaps(text) ? 1 : 0;
  }
  const bullets = /^\s*[-•*]\s/m.test(text) && !text.split('\n').some((l) => l.trim() && !/^\s*[-•*]\s/.test(l));
  if (isAllCaps(text) || !/[.,;:!?]/.test(text) || bullets) return 0;
  if (type === T.WRITING_ESSAY) return n >= 200 && n <= 300 ? 2 : n >= 120 && n <= 380 ? 1 : 0;
  if (type === T.LISTENING_SUMMARIZE_SPOKEN_TEXT) return n >= 50 && n <= 70 ? 2 : n >= 40 && n <= 100 ? 1 : 0;
  throw new Error(`${type} has no form trait`);
}

export interface Misspelling { word: string; correction: string }

/** Keep only reported misspellings that are really in the text; British and American spellings are both accepted. */
export function realMisspellings(text: string, reported: unknown): Misspelling[] {
  const present = new Set(words(text).map(bare));
  const seen = new Set<string>();
  return (Array.isArray(reported) ? reported : []).flatMap((m: any) => {
    const word = bare(String(m?.word ?? ''));
    const correction = String(m?.correction ?? '').trim();
    if (!word || !correction || !present.has(word) || seen.has(word) || spoken(word) === spoken(correction)) return [];
    seen.add(word);
    return [{ word, correction }];
  });
}

export const spellingScore = (misspellings: Misspelling[]): number => Math.max(0, 2 - misspellings.length);

const bare = (w: string) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

const NUMBERS = (
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
).split(' ');
const HOMOPHONES: Record<string, string> = {
  to: 'two', too: 'two', '2': 'two', for: 'four', their: 'there', "they're": 'there', "you're": 'your', "it's": 'its',
  no: 'know', right: 'write', here: 'hear', sea: 'see', by: 'buy', bye: 'buy', whether: 'weather', okay: 'ok',
};

/** Speech recognition writes the same sound in several ways; this maps them to one form. Never used to check spelling. */
function spoken(word: string): string {
  const w = bare(word);
  const n = NUMBERS[Number(w)] && /^\d+$/.test(w) ? NUMBERS[Number(w)] : w;
  return (HOMOPHONES[n] ?? n)
    .replace(/our(?=s|ed|ing|ite|al|able|$)/, 'or')
    .replace(/is(e|es|ed|ing|ation|ations)$/, 'iz$1')
    .replace(/yse(s|d)?$/, 'yze$1')
    .replace(/([bt])re(s)?$/, '$1er$2')
    .replace(/'/g, '');
}

const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'ah', 'hmm', 'mm']);

export function spokenTokens(text: string): string[] {
  return words((text || '').replace(/[-–—/]/g, ' ')).map(spoken).filter((w) => w && !FILLERS.has(w));
}

export interface Alignment { errors: number; missed: string[]; extra: string[]; matched: number }

/** Fewest replacements, omissions and insertions that turn the prompt into what was said. */
export function align(ref: string[], hyp: string[]): Alignment {
  const d = Array.from({ length: ref.length + 1 }, (_, i) => Array.from({ length: hyp.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= ref.length; i++) {
    for (let j = 1; j <= hyp.length; j++) {
      d[i][j] = Math.min(d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
    }
  }
  const missed: string[] = [];
  const extra: string[] = [];
  let matched = 0;
  let i = ref.length;
  let j = hyp.length;
  while (i || j) {
    if (i && j && d[i][j] === d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1)) {
      if (ref[i - 1] === hyp[j - 1]) matched++;
      else { missed.unshift(ref[i - 1]); extra.unshift(hyp[j - 1]); }
      i--; j--;
    } else if (i && d[i][j] === d[i - 1][j] + 1) missed.unshift(ref[--i]);
    else extra.unshift(hyp[--j]);
  }
  return { errors: d[ref.length][hyp.length], missed, extra, matched };
}

/** Read Aloud: one mark lost per wrong, missing or added word, shown on a 0-5 scale. */
export function readAloudContent(prompt: string, transcript: string) {
  const ref = spokenTokens(prompt);
  const a = align(ref, spokenTokens(transcript));
  const share = ref.length ? Math.max(0, ref.length - a.errors) / ref.length : 0;
  return { content: 5 * share, words: ref.length, ...a };
}

/** Repeat Sentence: 3 all words in order, 2 at least half, 1 less than half, 0 almost nothing. */
export function repeatSentenceContent(prompt: string, transcript: string) {
  const ref = spokenTokens(prompt);
  let hyp = spokenTokens(transcript);
  // Words before the first and after the last matching word are ignored by the official rule.
  const first = hyp.findIndex((w) => ref.includes(w));
  const last = hyp.length - 1 - [...hyp].reverse().findIndex((w) => ref.includes(w));
  hyp = first < 0 ? [] : hyp.slice(first, last + 1);
  const a = align(ref, hyp);
  const inOrder = longestCommonRun(ref, hyp);
  const content =
    !ref.length || inOrder <= Math.min(1, ref.length - 1) ? 0 : a.errors === 0 ? 3 : inOrder / ref.length >= 0.5 ? 2 : 1;
  return { content, words: ref.length, inOrder, ...a };
}

/** Length of the longest common subsequence: prompt words said in the right order. */
function longestCommonRun(a: string[], b: string[]): number {
  let row = new Array(b.length + 1).fill(0);
  for (const x of a) {
    const next = [0];
    b.forEach((y, j) => next.push(x === y ? row[j] + 1 : Math.max(row[j + 1], next[j])));
    row = next;
  }
  return row[b.length];
}

/** True when an accepted answer appears as whole words in what the learner said. */
export function shortAnswerMatches(said: string, accepted: string[]): boolean {
  const drop = new Set(['a', 'an', 'the']);
  const key = (s: string) => ` ${spokenTokens(s).filter((w) => !drop.has(w)).join(' ')} `;
  const s = key(said);
  return accepted.some((a) => key(a).trim() && s.includes(key(a)));
}

/** A quote counts as evidence only when the learner really wrote or said it. Stutters and punctuation are ignored. */
export function quoteIsReal(quote: string, source: string): boolean {
  const key = (s: string) => spokenTokens(s).filter((w, i, all) => w !== all[i - 1]).join(' ');
  const q = key(quote);
  return q.length > 0 && ` ${key(source)} `.includes(` ${q} `);
}
