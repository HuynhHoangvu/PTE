import React from 'react';
import { isAxiosError } from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { mockTestApi, attemptsApi } from '../api';
import { MainLayout } from '../components/layout/Sidebar';
import { Button, AudioPlayer, Waveform, ConfirmModal } from '../components/ui';
import { Question, QUESTION_TYPE_LABELS } from '../types';
import { useTranslation } from '../stores/languageStore';
import { useRecorder } from '../hooks/useRecorder';
import { parseReadingFibDrag } from '../utils/readingFibDrag';
import { parseListeningFibSegments } from '../utils/listeningFibSegments';
import { AIConsentModal } from '../components/ui/AIConsentModal';
import { BrandLogo } from '../components/common/BrandLogo';
import { 
  ClipboardList, 
  BarChart3, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Check, 
  AlertTriangle, 
  Mic, 
  Square, 
  GraduationCap, 
  Target, 
  ArrowRight, 
  X,
  FileQuestion,
  Wrench
} from 'lucide-react';

// ── Mock Test Library Page ─────────────────────────────────────────────────
export function MockTestPage() {
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const [tab, setTab] = React.useState<'library' | 'history'>('library');

  const { data: tests } = useQuery({ queryKey: ['mockTests'], queryFn: mockTestApi.list });
  const { data: history } = useQuery({ queryKey: ['mockHistory'], queryFn: mockTestApi.getHistory });

  const getStatus = (id: string) => {
    if (!history) return 'todo';
    const h = history.find((h: any) => h.mockTestId === id);
    if (!h) return 'todo';
    return h.status === 'COMPLETED' ? 'done' : 'progress';
  };

  const getScore = (id: string) => {
    if (!history) return null;
    const h = history.find((h: any) => h.mockTestId === id && h.status === 'COMPLETED');
    return h?.totalScore;
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-brand-cream">
        <div className="notebook-page">
          <h1 className="notebook-title mb-5">{t('mockTest.title')}</h1>
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-gray-200 mb-6">
            {(['library', 'history'] as const).map((tKey) => (
              <button key={tKey} onClick={() => setTab(tKey)}
                className={clsx('px-4 py-2.5 text-sm font-bold transition-colors border-b-2 -mb-px',
                  tab === tKey ? 'border-brand-black text-brand-black' : 'border-transparent text-gray-400 hover:text-gray-700'
                )}>
                {tKey === 'library' ? t('mockTest.library') : t('mockTest.history')}
              </button>
            ))}
          </div>

          {tab === 'library' && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
                <h2 className="font-display font-bold text-sm">{t('mockTest.library')}</h2>
              </div>
              {(tests || []).map((mt: any) => {
                const status = getStatus(mt.id);
                const score = getScore(mt.id);
                return (
                  <button type="button" key={mt.id}
                    className="notebook-row border-b border-gray-200 last:border-b-0"
                    onClick={() => navigate(`/mock-test/${mt.id}`)}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 mb-0.5">{mt.title}</p>
                      <p className="text-xs text-gray-400 mb-1.5">{mt.description}</p>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] bg-brand-yellow-light text-brand-yellow-deep font-bold px-2 py-0.5 rounded">
                          <Calendar size={11} /> {t('mockTest.updated')}: {mt.updatedYear}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {score && <span className="font-display font-semibold text-brand-orange">{score}/90</span>}
                      <span className={clsx('text-[10px] font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1',
                        status === 'done' ? 'bg-green-100 text-green-700' :
                        status === 'progress' ? 'bg-orange-100 text-brand-orange-deep' : 'bg-gray-100 text-gray-400'
                      )}>
                        {status === 'done' ? <><Check size={11} /> {t('common.completed')}</> :
                         status === 'progress' ? <><Clock size={11} /> {t('common.inProgress')}</> :
                         t('common.notStarted')}
                      </span>
                      <span className="text-sm text-brand-gold">
                        {status === 'progress' ? t('common.continue') : t('common.start')} →
                      </span>
                    </div>
                  </button>
                );
              })}
              {(!tests || tests.length === 0) && (
                <div className="py-16 text-center text-gray-400">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                    <ClipboardList size={24} />
                  </div>
                  <p className="font-semibold text-gray-600">Chưa có mock test nào</p>
                  <p className="text-xs text-gray-400 mt-1">Đề thi sẽ hiển thị ở đây khi được đồng bộ</p>
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="card overflow-hidden">
              {(history || []).map((h: any) => (
                <div key={h.id} className="flex items-center gap-4 px-5 py-4 border-b border-gray-50">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-gray-900">{h.mockTest?.title || 'Mock Test'}</p>
                    <p className="text-xs text-gray-400">{new Date(h.createdAt).toLocaleDateString('vi-VN')}</p>
                  </div>
                  <span className={clsx('text-[10px] font-bold px-2 py-1 rounded',
                    h.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                  )}>{h.status}</span>
                  {h.totalScore != null && (
                    <span className="font-display font-semibold text-brand-orange">
                      AI: {Math.round(h.totalScore)}
                    </span>
                  )}
                </div>
              ))}
              {(!history || history.length === 0) && (
                <div className="py-16 text-center text-gray-400">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                    <BarChart3 size={24} />
                  </div>
                  <p className="font-semibold text-gray-600">Chưa có lịch sử thi</p>
                  <p className="text-xs text-gray-400 mt-1">Lịch sử làm bài thi thử của bạn sẽ xuất hiện tại đây</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}

// ── Mock Test Exam Page (full screen) ─────────────────────────────────────
export function MockTestExamPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [attemptData, setAttemptData] = React.useState<any>(null);
  const [mockTestData, setMockTestData] = React.useState<any>(null);
  const [questions, setQuestions] = React.useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, any>>({});
  const [timeLeft, setTimeLeft] = React.useState(0);
  const [started, setStarted] = React.useState(false);
  const [showExitConfirm, setShowExitConfirm] = React.useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = React.useState(false);
  const [exitError, setExitError] = React.useState(false);
  const progress = React.useRef({ answers, currentQuestionIndex: currentIdx, timeRemainingSeconds: timeLeft });
  const autosaving = React.useRef<Promise<unknown> | null>(null);
  const submitting = React.useRef(false);
  const expired = React.useRef(false);

  React.useEffect(() => {
    progress.current = { answers, currentQuestionIndex: currentIdx, timeRemainingSeconds: timeLeft };
  }, [answers, currentIdx, timeLeft]);

  const startMutation = useMutation({
    mutationFn: () => mockTestApi.startAttempt(id!),
    onSuccess: (data) => {
      setAttemptData(data.attempt);
      setMockTestData(data.mockTest);
      setQuestions(data.questions || []);
      setTimeLeft(data.attempt.timeRemainingSeconds ?? (data.mockTest?.durationMinutes || 180) * 60);
      setCurrentIdx(data.attempt.currentQuestionIndex || 0);
      setAnswers(data.attempt.answers || {});
      setStarted(true);
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      await autosaving.current;
      return mockTestApi.submitAttempt(attemptData.id, progress.current);
    },
    onSuccess: (data) => navigate(`/mock-test/result/${data.attemptId}`),
    onError: () => { submitting.current = false; },
  });

  function submitExam() {
    if (!started || submitting.current) return;
    submitting.current = true;
    setShowSubmitConfirm(false);
    submitMutation.mutate();
  }

  async function exitExam() {
    setExitError(false);
    try {
      await autosaving.current;
      await mockTestApi.saveProgress(attemptData.id, progress.current);
      navigate('/mock-test');
    } catch {
      setShowExitConfirm(false);
      setExitError(true);
    }
  }

  React.useEffect(() => {
    if (!started) return;
    const timer = setInterval(() => setTimeLeft((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [started]);

  React.useEffect(() => {
    if (started && timeLeft === 0 && !expired.current) {
      expired.current = true;
      submitExam();
    }
  }, [started, timeLeft]);

  React.useEffect(() => {
    if (!started || !attemptData) return;
    const timer = setInterval(() => {
      if (submitting.current || autosaving.current) return;
      autosaving.current = mockTestApi.saveProgress(attemptData.id, progress.current)
        .catch(() => undefined)
        .finally(() => { autosaving.current = null; });
    }, 30000);
    return () => clearInterval(timer);
  }, [started, attemptData]);

  const speakingPending = isAxiosError(submitMutation.error) &&
    submitMutation.error.response?.data?.code === 'MOCK_SPEAKING_SCORING';

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const currentQ = questions[currentIdx];
  const sections = mockTestData?.sections || { speaking: [], writing: [], reading: [], listening: [] };

  // Determine current section index
  const speakingCount = sections.speaking?.length || 0;
  const writingCount = sections.writing?.length || 0;
  const readingCount = sections.reading?.length || 0;
  const currentSectionIdx =
    currentIdx < speakingCount ? 0 :
    currentIdx < speakingCount + writingCount ? 1 :
    currentIdx < speakingCount + writingCount + readingCount ? 2 : 3;

  const getSectionCount = (qids: string[]) => {
    const answered = qids.filter((qid) => answers[qid] !== undefined).length;
    return `${answered}/${qids.length}`;
  };

  const setAnswer = (qid: string, answer: any) => {
    setAnswers((prev) => ({ ...prev, [qid]: answer }));
  };

  /** Giống phòng thi thật: qua câu tiếp theo tự động, câu cuối thì dừng lại chờ bấm Nộp bài. */
  const goNext = () => {
    setCurrentIdx((p) => Math.min(p + 1, questions.length - 1));
  };

  if (!started) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center">
        <div className="study-hero mx-4 w-full max-w-md p-6 text-center sm:p-10">
          <img src="/kangaroo/mock-test.svg" width="72" height="72" alt="" className="mx-auto mb-4" />
          <h1 className="font-display font-semibold text-2xl mb-2">Sẵn sàng thi thử?</h1>
          <p className="text-sm text-gray-500 mb-6">Bài thi gồm Speaking, Writing, Reading và Listening. Thời gian: 3 giờ.</p>
          <Button variant="yellow" onClick={() => startMutation.mutate()} loading={startMutation.isPending} className="w-full py-3 text-base flex items-center justify-center gap-2">
            <span>Bắt đầu thi</span>
            <ArrowRight size={18} />
          </Button>
          <button onClick={() => navigate('/mock-test')} className="mt-3 text-sm text-gray-400 hover:text-gray-700">← Quay lại</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-6 sm:px-8 h-[3.25rem] sm:h-14 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <BrandLogo theme="light" size="sm" />
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-sm text-gray-500 hidden sm:inline">Time remaining</span>
          <span className={clsx('font-display font-semibold text-xl sm:text-2xl tabular-nums', timeLeft < 600 ? 'text-red-500' : 'text-brand-black')}>
            {fmt(timeLeft)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowExitConfirm(true)}>Exit</Button>
        </div>
      </header>

      {/* Content — rộng hơn để đọc bài / xem biểu đồ Describe Image */}
      <div className="flex-1 w-full max-w-[min(100%,92rem)] mx-auto px-4 sm:px-6 lg:px-10 py-4 sm:py-6">
        {currentQ ? (
          <div className="card overflow-hidden shadow-md border-gray-200/80">
            {/* Question Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 bg-amber-50 text-amber-700 rounded-lg flex items-center justify-center shrink-0 border border-amber-200">
                  <GraduationCap size={22} />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-lg sm:text-xl truncate">{currentQ.code}</p>
                  <p className="text-sm text-gray-500 truncate">{QUESTION_TYPE_LABELS[currentQ.type]}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-gray-400 tabular-nums shrink-0">
                  {currentIdx + 1}/{questions.length}
                </span>
                {answers[currentQ.id] !== undefined && (
                  <span className="inline-flex items-center gap-1 text-[10px] bg-green-50 text-green-700 border border-green-200 font-bold px-2 py-1 rounded">
                    <CheckCircle2 size={11} /> Answered
                  </span>
                )}
              </div>
            </div>

            {/* Question Body — key forces full remount on question change, resetting all recorder state */}
            <ExamQuestionBody
              key={currentQ.id}
              question={currentQ}
              currentAnswer={answers[currentQ.id]}
              onChange={(answer) => setAnswer(currentQ.id, answer)}
              goNext={goNext}
            />
          </div>
        ) : (
          <div className="card p-8 text-center text-gray-400">Đang tải câu hỏi...</div>
        )}
      </div>

      {/* Bottom bar */}
      <div className="bg-white border-t border-gray-100 px-4 sm:px-8 min-h-[4rem] py-2 flex flex-wrap items-center justify-between gap-y-2 sticky bottom-0 z-40">
        <div className="flex items-center gap-4 sm:gap-8 overflow-x-auto pb-0.5 max-w-full">
          {[
            { label: 'Speaking', qids: sections.speaking || [] },
            { label: 'Writing', qids: sections.writing || [] },
            { label: 'Reading', qids: sections.reading || [] },
            { label: 'Listening', qids: sections.listening || [] },
          ].map((s, i) => (
            <div key={s.label} className={clsx('text-sm sm:text-base whitespace-nowrap transition-colors shrink-0', i === currentSectionIdx ? 'font-bold border-b-2 border-brand-black pb-0.5' : 'text-gray-400')}>
              <p>{s.label}</p>
              <p className="text-xs sm:text-sm opacity-90">{getSectionCount(s.qids)} câu</p>
            </div>
          ))}
        </div>
        {(submitMutation.isError || exitError) && (
          <div role="alert" className="w-full text-sm text-red-700">
            {exitError && 'Chưa lưu được tiến trình. Bạn có thể thử thoát lại.'}
            {submitMutation.isError && (speakingPending
              ? 'Bài Speaking đang được chấm. Vui lòng thử nộp lại sau.'
              : 'Chưa nộp được bài. Đáp án vẫn ở trên màn hình.')}
            {submitMutation.isError && <button type="button" onClick={submitExam} className="ml-2 font-semibold underline">Thử nộp lại</button>}
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" disabled={currentIdx === 0 || submitMutation.isPending} onClick={() => setCurrentIdx((p) => p - 1)}>← Prev</Button>
          {currentIdx < questions.length - 1 ? (
            <Button variant="yellow" size="sm" onClick={goNext}>Next →</Button>
          ) : (
            <Button variant="orange" size="sm" onClick={() => setShowSubmitConfirm(true)} loading={submitMutation.isPending}>
              Nộp bài
            </Button>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={showExitConfirm}
        title="Thoát bài thi?"
        message="Tiến trình sẽ được lưu để bạn tiếp tục sau."
        confirmLabel="Thoát"
        onConfirm={exitExam}
        onCancel={() => setShowExitConfirm(false)}
      />
      <ConfirmModal
        isOpen={showSubmitConfirm}
        title="Nộp bài thi?"
        message="Sau khi nộp, bạn sẽ không thể chỉnh sửa câu trả lời nữa."
        confirmLabel="Nộp bài"
        danger={false}
        onConfirm={submitExam}
        onCancel={() => setShowSubmitConfirm(false)}
      />
    </div>
  );
}

// Câu hỏi thiếu dữ liệu bắt buộc theo từng dạng (lỗi content/crawl) — không phải
// thứ người thi cần thấy, nên tự bỏ qua thay vì hiện lỗi hoặc màn hình trống.
// Speaking tự có logic riêng (audioOnlySpeaking) trong ExamSpeakingSection nên bỏ qua ở đây.
const QUESTIONS_NEEDING_OPTIONS = new Set([
  'READING_MCQ_MULTIPLE_ANSWER', 'LISTENING_MCQ_MULTIPLE_ANSWER',
  'READING_MCQ_SINGLE_ANSWER', 'LISTENING_MCQ_SINGLE_ANSWER',
  'LISTENING_HIGHLIGHT_CORRECT_SUMMARY', 'LISTENING_SELECT_MISSING_WORD',
]);
const QUESTIONS_NEEDING_CONTENT = new Set([
  'READING_RE_ORDER_PARAGRAPH', 'READING_FIB_R', 'READING_FIB_R_W',
  'WRITING_ESSAY', 'WRITING_SUMMARIZE_WRITTEN_TEXT', 'LISTENING_HIGHLIGHT_INCORRECT_WORD',
]);
const SUPPORTED_TYPES = new Set([
  'WRITING_ESSAY', 'WRITING_SUMMARIZE_WRITTEN_TEXT', 'LISTENING_SUMMARIZE_SPOKEN_TEXT',
  'LISTENING_DICTATION', 'READING_MCQ_MULTIPLE_ANSWER', 'LISTENING_MCQ_MULTIPLE_ANSWER',
  'READING_MCQ_SINGLE_ANSWER', 'LISTENING_MCQ_SINGLE_ANSWER', 'LISTENING_HIGHLIGHT_CORRECT_SUMMARY',
  'LISTENING_SELECT_MISSING_WORD', 'READING_RE_ORDER_PARAGRAPH', 'READING_FIB_R', 'READING_FIB_R_W',
  'LISTENING_FIB_L', 'LISTENING_HIGHLIGHT_INCORRECT_WORD',
]);

function isQuestionBroken(question: Question): boolean {
  const { type } = question;
  if (type.startsWith('SPEAKING_')) return false; // ExamSpeakingSection tự kiểm tra riêng
  if (!SUPPORTED_TYPES.has(type)) return true; // dạng chưa hỗ trợ — cũng coi như lỗi, bỏ qua
  if (type.startsWith('LISTENING_') && !question.audioUrl) return true;
  if (QUESTIONS_NEEDING_OPTIONS.has(type) && (!question.options || question.options.length === 0)) return true;
  if (QUESTIONS_NEEDING_CONTENT.has(type) && !question.content?.trim()) return true;
  return false;
}

// ── Exam Question Renderer ─────────────────────────────────────────────────
function ExamQuestionBody({ question, currentAnswer, onChange, goNext }: {
  question: Question;
  currentAnswer: any;
  onChange: (answer: any) => void;
  goNext: () => void;
}) {
  const { type } = question;
  const broken = isQuestionBroken(question);

  React.useEffect(() => {
    if (broken) goNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [broken]);

  if (broken) {
    return <div className="p-8 text-center text-gray-400 text-sm">Đang chuyển sang câu tiếp theo...</div>;
  }

  // Speaking types - all use mic recorder with AI submission
  if (type.startsWith('SPEAKING_')) {
    return (
      <ExamSpeakingSection
        question={question}
        currentAnswer={currentAnswer}
        onAnswered={onChange}
        goNext={goNext}
      />
    );
  }

  // Writing - Essay
  if (type === 'WRITING_ESSAY') {
    return (
      <ExamTextAnswer
        question={question}
        value={currentAnswer || ''}
        onChange={onChange}
        placeholder="Write your essay here..."
        rows={10}
        minWords={200}
        maxWords={300}
      />
    );
  }

  // Writing - Summarize Written Text
  if (type === 'WRITING_SUMMARIZE_WRITTEN_TEXT') {
    return (
      <ExamTextAnswer
        question={question}
        value={currentAnswer || ''}
        onChange={onChange}
        placeholder="Type your one-sentence summary..."
        rows={4}
        maxWords={75}
      />
    );
  }

  // Listening - Summarize Spoken Text
  if (type === 'LISTENING_SUMMARIZE_SPOKEN_TEXT') {
    return (
      <ExamTextAnswer
        question={question}
        value={currentAnswer || ''}
        onChange={onChange}
        placeholder="Write a summary (50-70 words)..."
        rows={5}
        minWords={50}
        maxWords={70}
        withAudio
      />
    );
  }

  // Listening - Dictation
  if (type === 'LISTENING_DICTATION') {
    return (
      <ExamTextAnswer
        question={question}
        value={currentAnswer || ''}
        onChange={onChange}
        placeholder="Type exactly what you hear..."
        rows={3}
        withAudio
      />
    );
  }

  // MCQ Multiple
  if (type === 'READING_MCQ_MULTIPLE_ANSWER' || type === 'LISTENING_MCQ_MULTIPLE_ANSWER') {
    return (
      <ExamMCQ
        question={question}
        multiple
        value={currentAnswer || []}
        onChange={onChange}
        withAudio={type.startsWith('LISTENING_')}
      />
    );
  }

  // MCQ Single + listening variants
  if (type === 'READING_MCQ_SINGLE_ANSWER' || type === 'LISTENING_MCQ_SINGLE_ANSWER' ||
      type === 'LISTENING_HIGHLIGHT_CORRECT_SUMMARY' || type === 'LISTENING_SELECT_MISSING_WORD') {
    return (
      <ExamMCQ
        question={question}
        multiple={false}
        value={currentAnswer ? [currentAnswer] : []}
        onChange={(v: string[]) => onChange(v[0])}
        withAudio={type.startsWith('LISTENING_')}
      />
    );
  }

  // Reorder paragraphs
  if (type === 'READING_RE_ORDER_PARAGRAPH') {
    return (
      <ExamReorder
        question={question}
        value={currentAnswer || []}
        onChange={onChange}
      />
    );
  }

  // Reading FIB (drag words)
  if (type === 'READING_FIB_R' || type === 'READING_FIB_R_W') {
    return (
      <ExamFIB
        question={question}
        value={currentAnswer || {}}
        onChange={onChange}
      />
    );
  }

  // Listening FIB (type in blanks)
  if (type === 'LISTENING_FIB_L') {
    return (
      <ExamListeningFIB
        question={question}
        value={currentAnswer || {}}
        onChange={onChange}
      />
    );
  }

  // Highlight incorrect words
  if (type === 'LISTENING_HIGHLIGHT_INCORRECT_WORD') {
    return (
      <ExamHighlightWords
        question={question}
        value={currentAnswer || []}
        onChange={onChange}
      />
    );
  }

  return (
    <div className="p-8 text-center text-gray-400">
      <div className="w-12 h-12 mx-auto mb-2 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
        <Wrench size={22} />
      </div>
      <p className="text-sm font-medium text-gray-600">{type} - Đang hoàn thiện</p>
    </div>
  );
}

// ── Speaking Section ──────────────────────────────────────────────────────
function ExamSpeakingSection({ question, currentAnswer, onAnswered, goNext }: {
  question: Question;
  currentAnswer: any;
  onAnswered: (answer: any) => void;
  goNext: () => void;
}) {
  const answered    = currentAnswer !== undefined;
  const [submitting, setSubmitting] = React.useState(false);
  const showMic = !answered;

  const { state, elapsed, audioUrl, startRecording, stopRecording, showConsentModal, acceptConsent, declineConsent } = useRecorder({
    prepSeconds: 0,
    maxSeconds: question.responseTime || 40,
    onStop: async (blob: Blob, duration: number) => {
      setSubmitting(true);
      try {
        const result = await attemptsApi.submitSpeaking(question.id, blob, duration);
        onAnswered({ attemptId: result.id });
      } catch {
        onAnswered({ attemptId: null }); // offline fallback
      } finally {
        setSubmitting(false);
        // Giống phòng thi thật: nộp xong câu này thì qua câu tiếp theo luôn, không cho ghi lại.
        goNext();
      }
    },
  });

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const isReadAloud    = question.type === 'SPEAKING_READ_ALOUD';
  const isDescribeImage = question.type === 'SPEAKING_DESCRIBE_IMAGE';
  const hasAudio = !isReadAloud && !isDescribeImage && question.audioUrl;
  /** Giống phòng thi PTE: chỉ nghe, không đọc transcript thay cho audio. */
  const audioOnlySpeaking = new Set<string>([
    'SPEAKING_REPEAT_SENTENCE',
    'SPEAKING_RETELL_LECTURE',
    'SPEAKING_ANSWER_SHORT_QUESTION',
    'SPEAKING_SUMMARISE_GROUP_DISCUSSION',
  ]);
  const hideTranscriptAsReading = audioOnlySpeaking.has(question.type);
  // Câu hỏi thiếu dữ liệu bắt buộc (audioUrl) — nội dung lỗi của admin/crawl, không
  // phải thứ người thi cần thấy. Tự động bỏ qua sang câu tiếp theo thay vì hiện lỗi.
  const isBrokenQuestion = !isReadAloud && !isDescribeImage && !hasAudio && hideTranscriptAsReading;

  React.useEffect(() => {
    if (isBrokenQuestion && !answered) goNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBrokenQuestion, answered]);

  if (isBrokenQuestion) {
    return (
      <div className="p-8 text-center text-gray-400 text-sm">Đang chuyển sang câu tiếp theo...</div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {isReadAloud && question.content && (
        <div className="bg-gray-50 rounded-lg p-4 sm:p-5 border border-gray-200">
          <p className="text-[15px] sm:text-base leading-relaxed text-gray-800">{question.content}</p>
        </div>
      )}

      {isDescribeImage && (
        question.imageUrl ? (
          <div
            className="rounded-lg border border-gray-200 bg-white p-2 sm:p-4 flex items-center justify-center
                       min-h-[min(52vh,520px)] max-h-[min(78vh,900px)] w-full"
          >
            <img
              src={question.imageUrl}
              alt="Describe this chart or image"
              className="w-full h-auto max-h-[min(74vh,860px)] object-contain rounded-lg shadow-sm"
            />
          </div>
        ) : (
          <div className="min-h-[12rem] bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 text-base">
            Image not available
          </div>
        )
      )}

      {hasAudio && <AudioPlayer src={question.audioUrl} countdownSeconds={5} showSpeedControl />}

      {!isReadAloud && !isDescribeImage && !hasAudio && hideTranscriptAsReading && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-5 sm:px-6 text-center space-y-2">
          <p className="text-sm sm:text-base font-bold text-amber-900">Chưa có bản ghi âm cho câu này</p>
        </div>
      )}

      {!isReadAloud && !isDescribeImage && !hasAudio && question.content && !hideTranscriptAsReading && (
        <div className="bg-gray-50 rounded-lg p-4 sm:p-5 border border-gray-200">
          <p className="text-[15px] sm:text-base text-gray-800 leading-relaxed">{question.content}</p>
        </div>
      )}

      {/* Mic / recorded area */}
      {showMic ? (
        <div className="flex flex-col items-center gap-4 py-2 sm:py-4">
          {state === 'recording' && (
            <div className="bg-gray-50 rounded-lg border border-gray-200 py-5 px-6 sm:px-10 flex flex-col items-center w-full max-w-3xl">
              <Waveform active />
              <span className="text-sm text-gray-500 mt-2">{fmt(elapsed)} / {fmt(question.responseTime || 40)}</span>
            </div>
          )}
          <div className="flex items-center gap-5">
            {state === 'idle' && (
              <button onClick={startRecording}
                className="w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] rounded-full bg-brand-yellow hover:bg-brand-yellow-deep flex items-center justify-center transition-transform hover:scale-105"
                title="Bắt đầu ghi âm">
                <Mic size={28} className="text-brand-black" />
              </button>
            )}
            {state === 'recording' && (
              <button onClick={stopRecording}
                className="w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] rounded-full bg-white border-2 border-red-500 flex items-center justify-center transition-transform hover:scale-105"
                title="Dừng ghi âm">
                <Square size={22} className="text-red-500 fill-red-500" />
              </button>
            )}
            {(state === 'stopped' || submitting) && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin inline-block" />
                {submitting ? 'Đang gửi...' : 'Đang xử lý...'}
              </div>
            )}
          </div>
          {audioUrl && state === 'stopped' && !submitting && (
            <audio controls src={audioUrl} className="w-full h-8 mt-1" />
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-50 border border-green-400 flex items-center justify-center text-green-600">
              <CheckCircle2 size={20} />
            </div>
            <span className="text-sm font-bold text-green-600">Đã ghi âm — đang chuyển câu tiếp theo...</span>
          </div>
        </div>
      )}

      <AIConsentModal
        isOpen={showConsentModal}
        onAccept={acceptConsent}
        onDecline={declineConsent}
      />
    </div>
  );
}

// ── MCQ ───────────────────────────────────────────────────────────────────
function ExamMCQ({ question, multiple, value, onChange, withAudio }: {
  question: Question;
  multiple: boolean;
  value: string[];
  onChange: (v: string[]) => void;
  withAudio?: boolean;
}) {
  const options: { label: string; text: string }[] = question.options || [];

  const toggle = (label: string) => {
    if (multiple) {
      const next = value.includes(label) ? value.filter((x) => x !== label) : [...value, label];
      onChange(next);
    } else {
      onChange([label]);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4">
      {withAudio && question.audioUrl && (
        <AudioPlayer src={question.audioUrl} countdownSeconds={5} showSpeedControl />
      )}
      {question.content && (
        <div className="bg-gray-50 rounded-lg p-4 sm:p-5 border border-gray-200 max-h-60 sm:max-h-72 lg:max-h-80 overflow-y-auto">
          <p className="text-[15px] sm:text-base leading-relaxed text-gray-800">{question.content}</p>
        </div>
      )}
      {question.title && <p className="text-base sm:text-lg font-bold text-gray-800">{question.title}</p>}
      <div className="space-y-2.5">
        {options.map((opt) => {
          const isSelected = value.includes(opt.label);
          return (
            <label
              key={opt.label}
              onClick={() => toggle(opt.label)}
              className={clsx(
                'flex items-start gap-3 p-3.5 sm:p-4 rounded-lg border-2 cursor-pointer transition-all',
                isSelected ? 'border-brand-yellow bg-brand-yellow-soft' : 'border-gray-200 bg-white hover:border-brand-yellow hover:bg-brand-yellow-soft/50'
              )}
            >
              {multiple
                ? <div className={clsx('w-5 h-5 rounded border-2 mt-0.5 flex-shrink-0 flex items-center justify-center', isSelected ? 'bg-brand-yellow border-brand-yellow' : 'border-gray-300')}>{isSelected && <Check className="w-3.5 h-3.5 text-gray-950 stroke-[3]" />}</div>
                : <div className={clsx('w-5 h-5 rounded-full border-2 mt-0.5 flex-shrink-0', isSelected ? 'border-brand-yellow' : 'border-gray-300')}>{isSelected && <div className="w-2.5 h-2.5 rounded-full bg-brand-yellow m-auto mt-0.5" />}</div>
              }
              <div className="flex gap-2 flex-1 min-w-0">
                <span className="text-sm font-semibold text-gray-400 mt-0.5 shrink-0">{opt.label}</span>
                <span className="text-[15px] sm:text-base text-gray-800 leading-snug">{opt.text}</span>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

// ── Text Answer ───────────────────────────────────────────────────────────
function ExamTextAnswer({ question, value, onChange, placeholder, rows = 5, minWords, maxWords, withAudio }: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  minWords?: number;
  maxWords?: number;
  withAudio?: boolean;
}) {
  const wordCount = value.trim().split(/\s+/).filter(Boolean).length;
  const isOver = maxWords && wordCount > maxWords;
  const isUnder = minWords && wordCount < minWords;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4">
      {withAudio && question.audioUrl && (
        <AudioPlayer src={question.audioUrl} countdownSeconds={7} showSpeedControl />
      )}
      {question.content && (
        <div className="bg-gray-50 rounded-lg p-4 sm:p-5 border border-gray-200 max-h-60 sm:max-h-72 lg:max-h-80 overflow-y-auto">
          <p className="text-[15px] sm:text-base leading-relaxed text-gray-800">{question.content}</p>
        </div>
      )}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full border border-gray-200 rounded-lg p-4 sm:p-5 text-[15px] sm:text-base text-gray-800 resize-none focus:outline-none focus:border-brand-yellow transition-colors placeholder-gray-300 min-h-[8rem]"
        placeholder={placeholder}
      />
      <div className="flex justify-between items-center">
        <span className={clsx('text-sm font-semibold flex items-center gap-1',
          isOver ? 'text-red-500' : isUnder ? 'text-gray-400' : 'text-green-600'
        )}>
          {isOver && <AlertTriangle size={14} className="text-red-500 shrink-0" />}
          <span>
            {wordCount}{maxWords ? `/${maxWords}` : ''} words
            {isOver ? ' (Vượt quá giới hạn)' : isUnder ? ` (tối thiểu ${minWords})` : ''}
          </span>
        </span>
      </div>
    </div>
  );
}

// ── Reorder Paragraphs ────────────────────────────────────────────────────
function ExamReorder({ question, value, onChange }: {
  question: Question;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const allOptions: { label: string; text: string }[] = question.options || [];
  const placedLabels: string[] = value;
  const sourceParagraphs = allOptions.filter((o) => !placedLabels.includes(o.label));
  const targetParagraphs = placedLabels.map((l) => allOptions.find((o) => o.label === l)).filter(Boolean) as typeof allOptions;

  const moveToTarget = (item: typeof allOptions[0]) => {
    onChange([...placedLabels, item.label]);
  };

  const moveToSource = (item: typeof allOptions[0]) => {
    onChange(placedLabels.filter((l) => l !== item.label));
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <p className="text-sm font-bold text-gray-500 mb-2 uppercase tracking-wide">Source</p>
          <div className="space-y-2 min-h-36 border-2 border-dashed border-gray-200 rounded-lg p-2 sm:p-3">
            {sourceParagraphs.map((item) => (
              <div key={item.label} onClick={() => moveToTarget(item)}
                className="flex gap-2 bg-white border border-gray-200 rounded-lg p-3 sm:p-3.5 cursor-pointer hover:border-brand-yellow hover:bg-brand-yellow-soft transition-all">
                <span className="text-sm font-semibold text-gray-400 mt-0.5 flex-shrink-0">{item.label}</span>
                <span className="text-gray-800 text-[15px] sm:text-base leading-relaxed">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-bold text-gray-500 mb-2 uppercase tracking-wide">Your answer</p>
          <div className="space-y-2 min-h-36 border-2 border-dashed border-brand-yellow/40 rounded-lg p-2 sm:p-3 bg-brand-yellow-soft/30">
            {targetParagraphs.length === 0 && (
              <div className="flex items-center justify-center h-32 text-gray-400 text-base">+ Click to add</div>
            )}
            {targetParagraphs.map((item, idx) => (
              <div key={item.label} onClick={() => moveToSource(item)}
                className="flex gap-2 bg-white border border-brand-yellow rounded-lg p-3 sm:p-3.5 cursor-pointer hover:bg-brand-yellow-light transition-all">
                <span className="text-sm font-semibold text-brand-orange mt-0.5 flex-shrink-0">{idx + 1}.</span>
                <span className="text-gray-800 text-[15px] sm:text-base leading-relaxed">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Fill-in-Blanks (Reading / R&W drag pool) ───────────────────────────────
/** Dùng cùng parser với FillInBlanksReading: đoạn nằm ở `content`, không phải `options`. */
function ExamFIB({ question, value, onChange }: {
  question: Question;
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const { segments, wordBank } = parseReadingFibDrag(question);
  const usedWords = Object.values(value);
  const available = wordBank.filter((w) => !usedWords.includes(w));

  const fillBlank = (id: string, word: string) => {
    onChange({ ...value, [id]: word });
  };

  const clearBlank = (id: string) => {
    const next = { ...value };
    delete next[id];
    onChange(next);
  };

  return (
    <div className="px-5 py-5 space-y-4">
      <div className="text-[15px] sm:text-base leading-[2.2] text-gray-800">
        {segments.map((seg, i) => {
          if (seg.kind === "text") return <span key={i}>{seg.text}</span>;
          const id = seg.id;
          const val = value[id];
          return (
            <span key={i} onClick={() => val && clearBlank(id)}
              className={clsx(
                'inline-flex items-center min-w-[110px] mx-1 px-2 py-0.5 border-b-2 rounded cursor-pointer text-sm font-medium transition-colors',
                val ? 'border-brand-yellow bg-brand-yellow-light text-brand-black' : 'border-gray-400 bg-gray-50 text-gray-400'
              )}>
              {val || '\u00A0\u00A0\u00A0\u00A0\u00A0'}
              {val && <X size={12} className="ml-1 text-gray-400 inline shrink-0" />}
            </span>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
        {available.map((w, wi) => (
          <button
            key={`${w}-${wi}`}
            type="button"
            onClick={() => {
              const firstEmpty = segments.find((s) => s.kind === "blank" && !value[s.id]);
              if (firstEmpty?.kind === "blank") fillBlank(firstEmpty.id, w);
            }}
            className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:border-brand-yellow hover:bg-brand-yellow-soft transition-colors"
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Fill-in-Blanks (Listening - type) ────────────────────────────────────
function ExamListeningFIB({ question, value, onChange }: {
  question: Question;
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const segments = parseListeningFibSegments(question);
  let blankSeq = 0;

  return (
    <div className="px-5 py-5 space-y-4">
      <AudioPlayer src={question.audioUrl} countdownSeconds={7} showSpeedControl />
      <div className="text-[15px] sm:text-base leading-[2.5] text-gray-800">
        {segments.map((seg, i) => {
          if (!seg.isBlank) return <span key={i}>{seg.text}</span>;
          const id = String(++blankSeq);
          return (
            <input key={i} value={value[id] || ''}
              onChange={(e) => onChange({ ...value, [id]: e.target.value })}
              className="inline-block mx-1 px-2 py-0.5 border-b-2 border-gray-400 focus:border-brand-yellow outline-none bg-transparent text-sm min-w-[100px] text-brand-black font-medium" />
          );
        })}
      </div>
    </div>
  );
}

// ── Highlight Incorrect Words ─────────────────────────────────────────────
function ExamHighlightWords({ question, value, onChange }: {
  question: Question;
  value: number[];
  onChange: (v: number[]) => void;
}) {
  const words = (question.content || '').split(/(\s+)/);

  const toggle = (idx: number, word: string) => {
    if (!word.trim()) return;
    const next = value.includes(idx) ? value.filter((i) => i !== idx) : [...value, idx];
    onChange(next);
  };

  return (
    <div className="px-5 py-5 space-y-4">
      <AudioPlayer src={question.audioUrl} countdownSeconds={5} showSpeedControl />
      <div className="text-sm leading-[2] text-gray-800 bg-gray-50 rounded-lg p-4 border border-gray-200 select-none">
        {words.map((word, idx) => {
          if (!word.trim()) return <span key={idx}>{word}</span>;
          const isH = value.includes(idx);
          return (
            <span key={idx} onClick={() => toggle(idx, word)}
              className={clsx('cursor-pointer rounded px-0.5 transition-colors', isH ? 'bg-brand-yellow text-brand-black' : 'hover:bg-gray-200')}>
              {word}
            </span>
          );
        })}
      </div>
      <p className="text-xs text-gray-400">{value.length} từ được đánh dấu</p>
    </div>
  );
}
