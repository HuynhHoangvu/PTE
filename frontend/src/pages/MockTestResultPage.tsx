import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, ChevronRight, Headphones, Mic, PenTool } from 'lucide-react';
import { errorText, mockTestApi } from '../api';
import { BrandLogo } from '../components/common/BrandLogo';
import { CreditsChip } from '../components/common/Credits';
import { Button } from '../components/ui';
import { canBuyHere, useCredits } from '../hooks/useCredits';
import { showNoCredits } from '../stores/noCreditsStore';
import { QUESTION_TYPE_LABELS, type MockItem, type MockResult, type MockTestAttempt, type SkillScores } from '../types';

const SKILLS = [
  { key: 'speaking', label: 'Speaking', icon: Mic },
  { key: 'writing', label: 'Writing', icon: PenTool },
  { key: 'reading', label: 'Reading', icon: BookOpen },
  { key: 'listening', label: 'Listening', icon: Headphones },
] as const;

const ITEM_STATUS: Record<MockItem['status'], string> = {
  SCORED: '', SCORING: 'Đang chấm', UNSCORED: 'Chưa chấm', ERROR: 'Chấm lỗi', UNANSWERED: 'Bỏ trống', EXCLUDED: 'Câu lỗi, không tính',
};

type Loaded = MockTestAttempt & { legacy: boolean; result: MockResult | null };

export default function MockTestResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const credits = useCredits();

  const { data: attempt, isLoading, refetch } = useQuery<Loaded>({
    queryKey: ['mock-attempt', attemptId],
    queryFn: () => mockTestApi.getAttempt(attemptId!),
    refetchInterval: (q) => (q.state.data?.result?.counts.scoring ? 4000 : false),
    staleTime: 0,
  });
  const scoring = attempt?.result?.counts.scoring ?? 0;
  useEffect(() => { for (const k of ['credits', 'stats', 'mockHistory']) qc.invalidateQueries({ queryKey: [k] }); }, [scoring, qc]);

  const score = useMutation({
    mutationFn: () => mockTestApi.scoreWaiting(attemptId!),
    onSuccess: ({ started }) => { if (!started) showNoCredits(); refetch(); },
  });

  if (isLoading) return <div className="grid min-h-screen place-items-center bg-brand-cream"><span className="h-10 w-10 animate-spin rounded-full border-4 border-brand-gold border-t-transparent" role="status" aria-label="Đang tải" /></div>;
  if (!attempt) {
    return (
      <div className="grid min-h-screen place-content-center gap-4 bg-brand-cream text-center">
        <p className="font-bold">Không tìm thấy kết quả</p>
        <Button onClick={() => navigate('/mock-test')}>Về danh sách đề</Button>
      </div>
    );
  }

  const { result } = attempt;
  const scores: SkillScores = result?.scores ?? attempt.sectionScores ?? { speaking: null, writing: null, reading: null, listening: null };
  const overall = result ? (result.complete ? result.scores.overall : null) : attempt.totalScore ?? null;
  const waiting = result ? result.counts.unscored + result.counts.failed : 0;
  const minutes = attempt.startedAt && attempt.completedAt ? Math.round((+new Date(attempt.completedAt) - +new Date(attempt.startedAt)) / 60000) : null;

  return (
    <div className="min-h-screen bg-brand-cream">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 sm:px-8">
        <BrandLogo theme="light" size="sm" />
        <div className="flex items-center gap-2"><CreditsChip /><Button variant="ghost" size="sm" onClick={() => navigate('/mock-test')}>Danh sách đề</Button></div>
      </header>

      <main className="notebook-page space-y-6">
        <section className="study-hero flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div className="min-w-0">
            <h1 className="notebook-title break-words">{attempt.mockTest?.title || 'Thi thử'}</h1>
            {minutes != null && <p className="mt-1 text-sm text-gray-600">Làm trong {minutes} phút</p>}
          </div>
          <div className="sm:text-right">
            <p className="font-display text-4xl font-extrabold tabular-nums text-brand-primary">{overall != null ? Math.round(overall) : '—'}<span className="ml-1 text-sm font-normal text-brand-ink">/90</span></p>
            <p className="text-sm text-gray-700">{overall != null ? 'Điểm ước tính' : 'Có điểm tổng khi chấm xong mọi câu'}</p>
          </div>
        </section>

        {scoring > 0 && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-brand-mint px-4 py-3 text-sm font-medium text-brand-primary">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />Đang chấm {scoring} câu. Trang tự cập nhật, bạn có thể quay lại sau.
          </p>
        )}
        {waiting > 0 && scoring === 0 && (
          <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="min-w-52 flex-1 text-sm">
              Còn <b>{waiting} câu chưa chấm</b>.{' '}
              {credits && !credits.unlimited && <>Cần {waiting} lượt, bạn còn {credits.credits}.</>}
              {score.error && <span role="alert" className="block text-red-700">{errorText(score.error)}</span>}
            </p>
            {canBuyHere && credits && !credits.unlimited && credits.credits < waiting && <Button size="sm" variant="outline" onClick={() => navigate('/credits')}>Mua thêm lượt</Button>}
            <Button size="sm" loading={score.isPending} onClick={() => score.mutate()}>Chấm tiếp</Button>
          </section>
        )}

        <section aria-labelledby="skill-scores">
          <h2 id="skill-scores" className="notebook-heading mb-3">Điểm theo kỹ năng</h2>
          <dl className="notebook-list">
            {SKILLS.map(({ key, label, icon: Icon }) => {
              const value = scores[key];
              return (
                <div key={key} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <dt className="flex items-center gap-3 text-sm font-semibold"><Icon size={17} className="text-brand-gold" />{label}</dt>
                  <dd className="text-right font-semibold tabular-nums">
                    {value != null && result?.partialSkills.includes(key) && <span className="mr-2 text-xs font-normal text-amber-800">tạm tính</span>}
                    {value != null ? Math.round(value) : '—'}<span className="text-xs font-normal text-gray-600">/90</span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>

        {result && (
          <section aria-labelledby="items">
            <h2 id="items" className="notebook-heading mb-3">Từng câu</h2>
            <ul className="notebook-list">
              {result.items.map((it, i) => {
                const row = <>
                  <span className="w-6 shrink-0 text-xs tabular-nums text-gray-500">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{QUESTION_TYPE_LABELS[it.type] ?? it.type}<span className="ml-2 text-xs text-gray-500">{it.code}</span></span>
                  <span className={it.status === 'SCORED' ? 'font-semibold tabular-nums' : 'text-xs text-gray-600'}>
                    {it.status === 'SCORED' ? `${it.totalScore}/${it.maxScore}` : ITEM_STATUS[it.status]}
                  </span>
                </>;
                return (
                  <li key={it.questionId}>
                    {it.status === 'EXCLUDED'
                      ? <div className="notebook-row">{row}</div>
                      : <Link to={`/question/${it.questionId}`} className="notebook-row">{row}<ChevronRight size={15} className="shrink-0 text-gray-400" aria-hidden="true" /></Link>}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-gray-600">Bấm vào câu để xem nhận xét và luyện lại.</p>
          </section>
        )}

        <p className="text-xs leading-relaxed text-gray-600">
          {attempt.legacy
            ? 'Bài này được chấm bằng cách tính cũ, không so sánh trực tiếp với bài mới.'
            : 'Điểm 10 đến 90 do PTE Study ước tính từ thang chấm Pearson công bố. Đây không phải kết quả thi chính thức.'}
        </p>
        <Button variant="ghost" onClick={() => navigate(`/mock-test/${attempt.mockTestId}`)}>Thi lại đề này</Button>
      </main>
    </div>
  );
}
