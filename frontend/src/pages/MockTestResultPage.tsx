import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Mic, PenTool, BookOpen, Headphones, RotateCcw, List, Home, AlertCircle, Clock } from 'lucide-react';
import { mockTestApi } from '../api';
import { Button } from '../components/ui';
import { BrandLogo } from '../components/common/BrandLogo';

const SECTION_CONFIG = [
  { key: 'speaking', label: 'Speaking', icon: Mic },
  { key: 'writing',  label: 'Writing',  icon: PenTool },
  { key: 'reading',  label: 'Reading',  icon: BookOpen },
  { key: 'listening',label: 'Listening',icon: Headphones },
];

// PTE pass mark by component
const PASS_MARK = 65;

export default function MockTestResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const { data: attempt, isLoading } = useQuery({
    queryKey: ['mock-attempt', attemptId],
    queryFn: () => mockTestApi.getAttempt(attemptId!),
    enabled: !!attemptId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={40} className="text-gray-400 mx-auto mb-3" />
          <p className="font-bold text-gray-700">Không tìm thấy kết quả</p>
          <Button variant="yellow" className="mt-4" onClick={() => navigate('/mock-test')}>← Về Mock Test</Button>
        </div>
      </div>
    );
  }

  const total = Math.round(attempt.totalScore || 0);
  const isPassing = total >= PASS_MARK;
  const sections = attempt.sectionScores || { speaking: 0, writing: 0, reading: 0, listening: 0 };

  // Time taken
  let timeTaken = '';
  if (attempt.startedAt && attempt.completedAt) {
    const ms = new Date(attempt.completedAt).getTime() - new Date(attempt.startedAt).getTime();
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    timeTaken = `${mins} phút ${secs} giây`;
  }

  const mockTestTitle = attempt.mockTest?.title || 'Mock Test';

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-4 sm:px-8 h-14 flex items-center justify-between sticky top-0 z-30">
        <BrandLogo theme="light" size="sm" />
        <h1 className="font-display font-semibold text-base">Kết quả thi</h1>
        <Button variant="ghost" size="sm" onClick={() => navigate('/mock-test')}>← Về danh sách</Button>
      </header>

      <div className="notebook-page space-y-6">
        <section className="study-hero flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <p className="text-sm text-gray-600">{isPassing ? 'Đạt mục tiêu' : 'Chưa đạt mục tiêu'} · Mốc {PASS_MARK}/90</p>
            <h2 className="notebook-title mt-1 break-words">{mockTestTitle}</h2>
            {timeTaken && <p className="mt-3 flex items-center gap-2 text-xs text-gray-600"><Clock size={14} />{timeTaken}</p>}
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            <p className="font-display text-4xl font-extrabold tabular-nums text-brand-primary">{total}<span className="ml-1 text-sm font-normal text-brand-ink">/90</span></p>
            {isPassing && <img src="/kangaroo/celebrate.webp" width="480" height="480" alt="" className="study-mascot kangaroo-celebrate w-20 sm:w-28" />}
          </div>
        </section>

        <section aria-labelledby="skill-scores">
          <h3 id="skill-scores" className="notebook-heading mb-3">Điểm theo kỹ năng</h3>
          <dl className="notebook-list">
            {SECTION_CONFIG.map(({ key, label, icon: Icon }) => {
              const score = Math.round(sections[key as keyof typeof sections] || 0);
              return (
                <div key={key} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <dt className="flex items-center gap-3 text-sm font-semibold"><Icon size={17} className="text-brand-gold" />{label}</dt>
                  <dd className="tabular-nums font-semibold">{score}<span className="text-xs font-normal text-gray-600">/90</span></dd>
                </div>
              );
            })}
          </dl>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="yellow"
            className="flex-1 py-3"
            onClick={() => navigate(`/mock-test/${attempt.mockTestId}`)}
          >
            <RotateCcw size={15} className="mr-1.5 inline" /> Thi lại
          </Button>
          <Button
            variant="ghost"
            className="flex-1 py-3"
            onClick={() => navigate('/mock-test')}
          >
            <List size={15} className="mr-1.5 inline" /> Danh sách đề
          </Button>
          <Button
            variant="ghost"
            className="flex-1 py-3"
            onClick={() => navigate('/dashboard')}
          >
            <Home size={15} className="mr-1.5 inline" /> Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
