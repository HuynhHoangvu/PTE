import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronRight, Play, Target } from 'lucide-react';
import { mockTestApi, usersApi } from '../api';
import { BrandLogo } from '../components/common/BrandLogo';
import { CreditsChip } from '../components/common/Credits';
import { MainLayout } from '../components/layout/Sidebar';
import { MobileHeader } from '../mobile/layout/MobileShell';
import { useUserGoals } from '../mobile/pages/MOnboardingGate';
import { useAuthStore } from '../stores/authStore';
import { useTranslation } from '../stores/languageStore';
import { QUESTION_TYPE_LABELS, SKILL_TYPES, type QuestionSkill, type QuestionType } from '../types';

const skills = [
  { key: 'SPEAKING', asset: 'speaking', surface: 'bg-brand-speaking', label: 'nav.speaking', hint: ['Luyện phát âm và độ trôi chảy', 'Practice pronunciation and fluency'] },
  { key: 'WRITING', asset: 'writing', surface: 'bg-brand-writing', label: 'nav.writing', hint: ['Tóm tắt và viết luận', 'Summarize passages and write essays'] },
  { key: 'READING', asset: 'reading', surface: 'bg-brand-reading', label: 'nav.reading', hint: ['Đọc hiểu và nắm ý chính', 'Build comprehension and find the main idea'] },
  { key: 'LISTENING', asset: 'listening', surface: 'bg-brand-listening', label: 'nav.listening', hint: ['Nghe hiểu và ghi lại thông tin', 'Listen for details and take notes'] },
] as const;

type DashboardStats = {
  totalAttempts: number;
  avgScore: number | null;
  streakDays: number;
  skillStats: Partial<Record<QuestionSkill, { count: number }>>;
  recentAttempts: { skill?: QuestionSkill; questionType?: QuestionType }[];
};
type Mock = { id: string; title: string };
type MockAttempt = { id: string; mockTestId: string; status: string };

export function DashboardContent({ bankOnly = false }: { bankOnly?: boolean }) {
  const { t, language } = useTranslation();
  const vi = language === 'vi';
  const { user } = useAuthStore();
  const { targetScore, examDate } = useUserGoals();
  const { data: stats, isError } = useQuery<DashboardStats>({ queryKey: ['stats'], queryFn: usersApi.getStats });
  const { data: tests } = useQuery<Mock[]>({ queryKey: ['mockTests'], queryFn: mockTestApi.list, enabled: !bankOnly });
  const { data: history } = useQuery<MockAttempt[]>({ queryKey: ['mockHistory'], queryFn: mockTestApi.getHistory, enabled: !bankOnly });
  const name = user?.fullName?.trim().split(/\s+/).pop();
  const lastAttempt = stats?.recentAttempts?.[0];
  const practiceSkill = lastAttempt?.skill ?? 'SPEAKING';
  const requestedType = lastAttempt?.questionType ?? (lastAttempt ? undefined : 'SPEAKING_READ_ALOUD');
  const practiceType = requestedType && SKILL_TYPES[practiceSkill]?.includes(requestedType) ? requestedType : undefined;
  const skillPath = '/practice/' + practiceSkill.toLowerCase();
  const continuePath = practiceType ? skillPath + '/' + practiceType.toLowerCase() : skillPath;
  const practiceLabel = practiceType ? QUESTION_TYPE_LABELS[practiceType] : t('nav.' + practiceSkill.toLowerCase());

  return (
    <div className="notebook-page space-y-6 sm:space-y-8">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="notebook-title">
          {bankOnly ? (vi ? 'Ngân hàng câu hỏi' : 'Question bank') : (vi ? 'Luyện tập hôm nay' : 'Today’s practice')}
        </h1>
        {!bankOnly && name && <p className="text-sm font-medium text-brand-ink">{vi ? 'Xin chào,' : 'Hello,'} {name}!</p>}
      </header>

      {!bankOnly && (
        <section className="study-hero study-enter grid items-center gap-4 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="relative flex min-w-0 items-center gap-3 sm:gap-6">
            <img src="/kangaroo/welcome.webp" width="700" height="700" alt="" className="study-mascot kangaroo-wave w-[35%] max-w-[12.5rem] shrink-0" fetchPriority="high" />
            <div className="min-w-0 space-y-3 sm:space-y-4">
              <h2 className="font-display text-xl font-extrabold leading-tight text-brand-ink sm:text-3xl">
                {vi ? 'Cùng luyện tập thôi!' : 'Let’s practice!'}
              </h2>
              <Link to={continuePath} className="btn-yellow study-cta justify-start text-sm sm:text-base">
                <Play size={16} className="shrink-0 fill-current" aria-hidden="true" />
                {lastAttempt ? (vi ? 'Tiếp tục' : 'Continue') : (vi ? 'Luyện' : 'Practice')} {practiceLabel}
              </Link>
            </div>
          </div>
          <dl className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-1">
            <div className="min-w-0 rounded-[20px] bg-white p-3 sm:p-4">
              <dt className="flex items-center gap-2 text-xs font-medium text-brand-ink sm:text-sm">
                <Target size={17} className="shrink-0 text-brand-primary" aria-hidden="true" /> {vi ? 'Mục tiêu PTE' : 'PTE target'}
              </dt>
              <dd className="mt-1 font-display text-lg font-extrabold text-brand-ink sm:text-xl">
                {targetScore ? `${targetScore}+` : (vi ? 'Chưa đặt' : 'Unspecified')}
              </dd>
              {examDate && <dd className="mt-1 text-xs text-gray-600">{new Date(examDate + 'T00:00:00').toLocaleDateString(vi ? 'vi-VN' : 'en')}</dd>}
            </div>
            <div className="min-w-0 rounded-[20px] bg-white p-3 sm:p-4">
              <dt className="flex items-center gap-2 text-xs font-medium text-brand-ink sm:text-sm">
                <CalendarDays size={17} className="shrink-0 text-brand-primary" aria-hidden="true" /> {vi ? 'Lượt luyện đã ghi nhận' : 'Recorded practice attempts'}
              </dt>
              <dd className="mt-1 font-display text-lg font-extrabold tabular-nums text-brand-ink sm:text-xl">{stats?.totalAttempts ?? '—'}</dd>
              {!!stats?.streakDays && <dd className="mt-1 text-xs text-gray-600">{stats.streakDays} {vi ? 'ngày liên tiếp' : 'days in a row'}</dd>}
            </div>
          </dl>
        </section>
      )}

      <section aria-labelledby="practice-skills">
        <h2 id="practice-skills" className="notebook-heading mb-3">{vi ? 'Luyện theo kỹ năng' : 'Practice by skill'}</h2>
        {isError && <p className="mb-2 text-sm text-gray-600">{vi ? 'Chưa tải được tiến độ học.' : 'Study progress is unavailable.'}</p>}
        <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {skills.map(({ key, label, asset, surface, hint }, index) => (
            <li key={key} className="study-enter min-w-0" style={{ animationDelay: `${60 + 65 * index}ms` }}>
              <Link to={'/practice/' + asset} className={'study-skill ' + surface}>
                <div className="flex w-full items-center justify-between gap-2">
                  <img src={`/kangaroo/${asset}.svg`} width="52" height="52" alt="" className="size-10 sm:size-[52px]" />
                  <span className="rounded-full bg-white/80 p-1.5 text-brand-primary"><ChevronRight size={16} aria-hidden="true" /></span>
                </div>
                <span className="font-display text-lg font-extrabold leading-tight text-brand-ink sm:text-xl">{t(label)}</span>
                <span className="text-xs text-brand-ink/85 sm:text-sm">{hint[vi ? 0 : 1]}</span>
                {stats && <span className="mt-auto pt-1 text-xs font-semibold text-brand-ink">{stats.skillStats?.[key]?.count ?? 0} {vi ? 'lượt luyện' : 'attempts'}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {!bankOnly && (
        <section aria-labelledby="practice-tests" className="study-enter card p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <img src="/kangaroo/mock-test.svg" width="56" height="56" alt="" />
            <div className="min-w-0 grow">
              <h2 id="practice-tests" className="notebook-heading">{t('mockTest.title')}</h2>
              <p className="mt-1 text-sm text-gray-600">{vi ? 'Làm quen với cấu trúc bài thi PTE Academic.' : 'Get familiar with the PTE Academic exam format.'}</p>
            </div>
            <Link to="/mock-test" className="btn-ghost border-brand-primary text-brand-primary">{vi ? 'Xem đề thi' : 'Browse tests'} <ArrowRight size={16} /></Link>
          </div>
          {!!tests?.length && (
            <ul className="mt-3 divide-y divide-green-100 border-t border-green-100">
              {tests.slice(0, 3).map((test) => {
                const previous = history?.find((attempt) => attempt.mockTestId === test.id);
                const to = previous?.status === 'COMPLETED' ? '/mock-test/result/' + previous.id : '/mock-test/' + test.id;
                return <li key={test.id}>
                  <Link to={to} className="notebook-row rounded-xl">
                    <span className="grow font-medium">{test.title}</span>
                    <ArrowRight size={15} className="shrink-0 text-brand-primary" />
                  </Link>
                </li>;
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return <MainLayout><DashboardContent /></MainLayout>;
}

export function DesktopQuestionBank() {
  return <MainLayout><DashboardContent bankOnly /></MainLayout>;
}

export function MobileDashboard() {
  return <><MobileHeader title={<BrandLogo size="sm" />} right={<CreditsChip />} /><DashboardContent /></>;
}
