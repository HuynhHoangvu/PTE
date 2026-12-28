import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDownUp, ArrowRight, BookOpen, CircleHelp, FileAudio, FileText, Highlighter,
  Image, ListChecks, ListTodo, MessageCircle, Mic2, PanelsTopLeft, PenLine,
  Presentation, Repeat2, TextCursorInput, Users, type LucideIcon,
} from 'lucide-react';
import { questionsApi } from '../api';
import { MainLayout } from '../components/layout/Sidebar';
import { MobileBackHeader } from '../mobile/layout/MobileShell';
import { useTranslation } from '../stores/languageStore';
import { QUESTION_TYPE_LABELS, SKILL_TYPES, type QuestionSkill, type QuestionType } from '../types';

const QUESTION_TYPE_ICONS: Record<QuestionType, LucideIcon> = {
  SPEAKING_READ_ALOUD: Mic2,
  SPEAKING_REPEAT_SENTENCE: Repeat2,
  SPEAKING_DESCRIBE_IMAGE: Image,
  SPEAKING_RETELL_LECTURE: Presentation,
  SPEAKING_ANSWER_SHORT_QUESTION: CircleHelp,
  SPEAKING_SUMMARISE_GROUP_DISCUSSION: Users,
  SPEAKING_RESPOND_TO_SITUATION: MessageCircle,
  WRITING_SUMMARIZE_WRITTEN_TEXT: FileText,
  WRITING_ESSAY: PenLine,
  READING_FIB_R_W: TextCursorInput,
  READING_MCQ_MULTIPLE_ANSWER: ListChecks,
  READING_RE_ORDER_PARAGRAPH: ArrowDownUp,
  READING_FIB_R: BookOpen,
  READING_MCQ_SINGLE_ANSWER: ListTodo,
  LISTENING_SUMMARIZE_SPOKEN_TEXT: FileAudio,
  LISTENING_MCQ_MULTIPLE_ANSWER: ListChecks,
  LISTENING_FIB_L: TextCursorInput,
  LISTENING_HIGHLIGHT_CORRECT_SUMMARY: PanelsTopLeft,
  LISTENING_MCQ_SINGLE_ANSWER: ListTodo,
  LISTENING_SELECT_MISSING_WORD: CircleHelp,
  LISTENING_HIGHLIGHT_INCORRECT_WORD: Highlighter,
  LISTENING_DICTATION: PenLine,
};

const QUESTION_ICON_COLORS: Record<QuestionSkill, string> = {
  SPEAKING: 'bg-brand-speaking text-rose-800',
  WRITING: 'bg-brand-writing text-amber-900',
  READING: 'bg-brand-reading text-blue-800',
  LISTENING: 'bg-brand-listening text-violet-800',
};

function SkillContents({ mobile }: { mobile: boolean }) {
  const { skill } = useParams<{ skill: string }>();
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const vi = language === 'vi';
  const skillKey = (skill ?? '').toUpperCase() as QuestionSkill;
  const types = SKILL_TYPES[skillKey] ?? [];
  const label = types.length ? t('nav.' + skillKey.toLowerCase()) : (vi ? 'Không tìm thấy kỹ năng' : 'Skill not found');
  const { data: progress, isError } = useQuery({
    queryKey: ['skillProgress', skillKey],
    queryFn: () => questionsApi.getSkillProgress(skillKey),
    enabled: types.length > 0,
  });

  return (
    <>
      {mobile && <MobileBackHeader title={vi ? 'Ngân hàng câu hỏi' : 'Question bank'} onBack={() => navigate('/practice')} />}
      {/* no top padding here: this route sits inside MobileShell, which already clears the fixed header */}
      <div>
        <div className="notebook-page space-y-5">
          <div className="study-hero flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <div className="flex items-center gap-3">
                {types.length > 0 && <img src={`/kangaroo/${skillKey.toLowerCase()}.svg`} alt="" width="48" height="48" />}
                <h1 className="notebook-title">{label}</h1>
              </div>
              {types.length > 0 && <p className="mt-2 text-sm text-gray-600">{types.length} {vi ? 'dạng bài' : 'question types'}</p>}
            </div>
            <Link to="/mock-test" className="btn-ghost">{t('mockTest.title')}</Link>
          </div>
          {isError && <p role="status" className="text-sm text-gray-600">{vi ? 'Chưa tải được tiến độ học.' : 'Study progress is unavailable.'}</p>}
          {types.length > 0 && <ul className="notebook-list">
            {types.map((type) => {
              const counts = progress?.[type];
              const Icon = QUESTION_TYPE_ICONS[type];
              return (
                <li key={type}>
                  <Link to={`/practice/${skillKey.toLowerCase()}/${type.toLowerCase()}`} className="notebook-row group focus-visible:outline-offset-[-3px]">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${QUESTION_ICON_COLORS[skillKey]}`} aria-hidden="true">
                      <Icon size={18} strokeWidth={2} className="motion-safe:transition-transform motion-safe:group-hover:-rotate-6" />
                    </span>
                    <span className="min-w-0 grow font-semibold">{QUESTION_TYPE_LABELS[type]}</span>
                    {counts && <span className="shrink-0 text-xs tabular-nums text-gray-600">{counts.done}/{counts.total}</span>}
                    <ArrowRight size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>}
        </div>
      </div>
    </>
  );
}
export default function SkillPage() {
  return <MainLayout><SkillContents mobile={false} /></MainLayout>;
}
export function MobileSkillPage() {
  return <div className="mobile-page-full"><SkillContents mobile /></div>;
}
