export type QuestionSkill = 'SPEAKING' | 'WRITING' | 'READING' | 'LISTENING';

export type QuestionType =
  | 'SPEAKING_READ_ALOUD' | 'SPEAKING_REPEAT_SENTENCE' | 'SPEAKING_DESCRIBE_IMAGE'
  | 'SPEAKING_RETELL_LECTURE' | 'SPEAKING_ANSWER_SHORT_QUESTION'
  | 'SPEAKING_SUMMARISE_GROUP_DISCUSSION' | 'SPEAKING_RESPOND_TO_SITUATION'
  | 'WRITING_SUMMARIZE_WRITTEN_TEXT' | 'WRITING_ESSAY'
  | 'READING_FIB_R_W' | 'READING_MCQ_MULTIPLE_ANSWER' | 'READING_RE_ORDER_PARAGRAPH'
  | 'READING_FIB_R' | 'READING_MCQ_SINGLE_ANSWER'
  | 'LISTENING_SUMMARIZE_SPOKEN_TEXT' | 'LISTENING_MCQ_MULTIPLE_ANSWER'
  | 'LISTENING_FIB_L' | 'LISTENING_HIGHLIGHT_CORRECT_SUMMARY'
  | 'LISTENING_MCQ_SINGLE_ANSWER' | 'LISTENING_SELECT_MISSING_WORD'
  | 'LISTENING_HIGHLIGHT_INCORRECT_WORD' | 'LISTENING_DICTATION';

export interface Question {
  id: string;
  code: string;
  skill: QuestionSkill;
  type: QuestionType;
  title?: string;
  content?: string;
  audioUrl?: string;
  imageUrl?: string;
  options?: any;
  correctAnswer?: any;
  suggestedAnswer?: string;
  transcript?: string;
  tips?: string;
  level: 'Easy' | 'Medium' | 'Hard';
  isTrending: boolean;
  isRepeated: boolean;
  prepTime: number;
  responseTime: number;
  minWords?: number;
  maxWords?: number;
}

export type AttemptStatus = 'PENDING' | 'SCORING' | 'SCORED' | 'ERROR' | 'UNSCORED';

export interface ContentEvidence { quotes?: string[]; covered?: string[]; missed?: string[]; reason?: string; needsReview?: boolean }

export interface Attempt {
  id: string;
  questionId: string;
  textAnswer?: string | null;
  selectedAnswers?: any;
  totalScore?: number | null;
  /** Null for old attempts whose scale is unknown. */
  maxScore?: number | null;
  scoreRatio?: number | null;
  scoreBreakdown?: Record<string, any> | null;
  scoredBy?: 'code' | 'ai' | 'offline' | 'human' | null;
  evidence?: Record<string, any> | null;
  feedback?: string | null;
  tutorTip?: string | null;
  wordErrors?: { word: string; issue: string; tip: string }[] | null;
  vocabSuggestions?: { original: string; better: string; reason: string }[] | null;
  transcription?: string | null;
  status: AttemptStatus;
  duration?: number;
  createdAt: string;
}

export interface CreditPack { id: string; name: string; credits: number; amountVnd: number; isActive: boolean; sortOrder: number }

export interface LedgerEntry { id: string; delta: number; balance: number; reason: string; note?: string | null; createdAt: string }

export interface Payment {
  id: string;
  planName: string;
  credits?: number | null;
  amountVnd: number;
  transferContent: string;
  status: 'pending' | 'verified' | 'rejected';
  adminNote?: string | null;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  plan: 'free' | 'premium';
  role?: 'admin' | 'user' | 'teacher';
  avatarUrl?: string;
  streakDays: number;
  totalAttempts: number;
  averageScore: number;
  lastActiveAt?: string;
}

export interface MockTest {
  id: string;
  code: string;
  title: string;
  description?: string;
  sections: { speaking: string[]; writing: string[]; reading: string[]; listening: string[] };
  durationMinutes: number;
  updatedYear?: string;
  questionCount?: number;
  creditsNeeded?: number;
}

export type SkillScores = Record<'speaking' | 'writing' | 'reading' | 'listening', number | null>;

export interface MockTestAttempt {
  id: string;
  mockTestId: string;
  mockTest?: { id: string; code: string; title: string };
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  /** Null until every item has a score. */
  totalScore?: number | null;
  sectionScores?: SkillScores | null;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface MockItem {
  questionId: string;
  code: string;
  type: QuestionType;
  skill: QuestionSkill;
  title?: string | null;
  needsAi: boolean;
  attemptId: string | null;
  status: 'SCORED' | 'SCORING' | 'UNSCORED' | 'ERROR' | 'UNANSWERED' | 'EXCLUDED';
  totalScore: number | null;
  maxScore: number | null;
  ratio: number | null;
}

export interface MockResult {
  items: MockItem[];
  scores: SkillScores & { overall: number | null };
  partialSkills: string[];
  complete: boolean;
  counts: { scoring: number; unscored: number; failed: number; unanswered: number; excluded: number };
}

export const TRAIT_LABELS: Record<string, string> = {
  content: 'Nội dung',
  form: 'Hình thức',
  structure: 'Phát triển ý',
  grammar: 'Ngữ pháp',
  linguistic: 'Diễn đạt',
  vocabulary: 'Từ vựng',
  spelling: 'Chính tả',
  pronunciation: 'Phát âm',
  fluency: 'Trôi chảy',
};

// Label maps
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  SPEAKING_READ_ALOUD: 'Read Aloud',
  SPEAKING_REPEAT_SENTENCE: 'Repeat Sentence',
  SPEAKING_DESCRIBE_IMAGE: 'Describe Image',
  SPEAKING_RETELL_LECTURE: 'Retell Lecture',
  SPEAKING_ANSWER_SHORT_QUESTION: 'Answer Short Question',
  SPEAKING_SUMMARISE_GROUP_DISCUSSION: 'Summarize Group Discussion',
  SPEAKING_RESPOND_TO_SITUATION: 'Respond to a Situation',
  WRITING_SUMMARIZE_WRITTEN_TEXT: 'Summarize Written Text',
  WRITING_ESSAY: 'Write Essay',
  READING_FIB_R_W: 'R&W: Fill in the Blanks',
  READING_MCQ_MULTIPLE_ANSWER: 'MC, Choose Multiple Answers',
  READING_RE_ORDER_PARAGRAPH: 'Re-order Paragraphs',
  READING_FIB_R: 'Fill in the Blanks (Reading)',
  READING_MCQ_SINGLE_ANSWER: 'MC, Choose Single Answer',
  LISTENING_SUMMARIZE_SPOKEN_TEXT: 'Summarize Spoken Text',
  LISTENING_MCQ_MULTIPLE_ANSWER: 'MC, Choose Multiple Answers',
  LISTENING_FIB_L: 'Fill in the Blanks (Listening)',
  LISTENING_HIGHLIGHT_CORRECT_SUMMARY: 'Highlight Correct Summary',
  LISTENING_MCQ_SINGLE_ANSWER: 'MC, Choose Single Answer',
  LISTENING_SELECT_MISSING_WORD: 'Select Missing Words',
  LISTENING_HIGHLIGHT_INCORRECT_WORD: 'Highlight Incorrect Words',
  LISTENING_DICTATION: 'Write from Dictation',
};

export const SKILL_TYPES: Record<QuestionSkill, QuestionType[]> = {
  SPEAKING: [
    'SPEAKING_READ_ALOUD','SPEAKING_REPEAT_SENTENCE','SPEAKING_DESCRIBE_IMAGE',
    'SPEAKING_RETELL_LECTURE','SPEAKING_ANSWER_SHORT_QUESTION',
    'SPEAKING_SUMMARISE_GROUP_DISCUSSION','SPEAKING_RESPOND_TO_SITUATION',
  ],
  WRITING: ['WRITING_SUMMARIZE_WRITTEN_TEXT','WRITING_ESSAY'],
  READING: [
    'READING_FIB_R_W','READING_MCQ_MULTIPLE_ANSWER','READING_RE_ORDER_PARAGRAPH',
    'READING_FIB_R','READING_MCQ_SINGLE_ANSWER',
  ],
  LISTENING: [
    'LISTENING_SUMMARIZE_SPOKEN_TEXT','LISTENING_MCQ_MULTIPLE_ANSWER','LISTENING_FIB_L',
    'LISTENING_HIGHLIGHT_CORRECT_SUMMARY','LISTENING_MCQ_SINGLE_ANSWER',
    'LISTENING_SELECT_MISSING_WORD','LISTENING_HIGHLIGHT_INCORRECT_WORD','LISTENING_DICTATION',
  ],
};
