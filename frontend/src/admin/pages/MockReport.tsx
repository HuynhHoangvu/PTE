import { Link, useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { errorText } from '../../api';
import { Button } from '../../components/ui';
import { QUESTION_TYPE_LABELS, type MockItem } from '../../types';
import type { MockReport as Report } from '../api';
import { Notice, PageHeader, useAdminQuery, when } from '../ui';

const SKILLS = ['speaking', 'writing', 'reading', 'listening'] as const;
const STATUS: Record<MockItem['status'], string> = { SCORED: '', SCORING: 'Đang chấm', UNSCORED: 'Chưa chấm', ERROR: 'Chấm lỗi', UNANSWERED: 'Bỏ trống', EXCLUDED: 'Câu lỗi, không tính' };

export default function MockReport() {
  const { id } = useParams();
  const { data: m, error } = useAdminQuery<Report>(`reviews/mocks/${id}`);
  if (error) return <Notice>{errorText(error)}</Notice>;
  if (!m) return <p role="status" className="text-sm text-gray-600">Đang tải…</p>;
  const scores = m.result?.scores ?? m.sectionScores;
  const overall = m.result ? (m.result.complete ? m.result.scores.overall : null) : m.totalScore;
  return (
    <>
      <div className="print:hidden"><PageHeader title="Bài thi thử" back="/admin/reviews?view=mocks"><Button size="sm" variant="outline" onClick={() => window.print()}><Printer size={15} /> In phiếu</Button></PageHeader></div>
      <article className="card p-6 print:border-0 print:shadow-none">
        <p className="text-sm font-bold text-brand-primary">PTE Study</p>
        <h1 className="font-display text-2xl font-extrabold">Kết quả thi thử</h1>
        <p className="mb-5 text-sm text-gray-700">Điểm ước tính, không phải kết quả chính thức. PTE Study không thuộc Pearson.</p>
        <dl className="mb-6 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {[['Học viên', m.user.fullName], ['Email', m.user.email], ['Đề', m.mockTest?.title], ['Nộp bài', when(m.completedAt)]].map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-gray-600">{k}:</dt><dd className="font-semibold">{v}</dd></div>)}
        </dl>
        <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {([['Tổng', overall], ...SKILLS.map((s) => [s[0].toUpperCase() + s.slice(1), scores?.[s]])] as [string, number | null | undefined][]).map(([k, v]) => (
            <div key={k} className="rounded-lg border border-gray-200 p-3"><dt className="text-xs text-gray-600">{k}</dt><dd className="font-display text-2xl font-extrabold tabular-nums">{v != null ? Math.round(v) : '—'}<span className="text-xs font-normal">/90</span></dd></div>
          ))}
        </dl>
        {m.status !== 'COMPLETED' && <p className="text-sm">Học viên chưa nộp bài.</p>}
        {m.legacy && <p className="text-sm">Bài này được chấm bằng cách tính cũ nên không có chi tiết từng câu.</p>}
        {m.result && !m.result.complete && <p className="mb-3 text-sm text-amber-900">Còn câu chưa chấm. Điểm kỹ năng đang là tạm tính.</p>}
        {m.result && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-300 text-xs"><tr><th className="py-2">Câu</th><th>Dạng</th><th className="text-right">Điểm</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {m.result.items.map((it) => (
                <tr key={it.questionId}>
                  <td className="py-1.5">{it.attemptId ? <Link to={`/admin/reviews/${it.attemptId}`} className="font-semibold text-brand-primary hover:underline">{it.code}</Link> : it.code}</td>
                  <td>{QUESTION_TYPE_LABELS[it.type]}</td>
                  <td className="text-right tabular-nums">{it.status === 'SCORED' ? `${it.totalScore}/${it.maxScore}` : STATUS[it.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
    </>
  );
}
