import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { errorText } from '../../api';
import { QUESTION_TYPE_LABELS } from '../../types';
import type { Dashboard as Data } from '../api';
import { Notice, PageHeader, useAdminQuery, vnd } from '../ui';

const num = (n: number) => n.toLocaleString('vi-VN');

export default function Dashboard() {
  const { data, error } = useAdminQuery<Data>('dashboard');
  if (error) return <Notice>{errorText(error, 'Chưa tải được tổng quan.')}</Notice>;
  if (!data) return <p role="status" className="text-sm text-gray-600">Đang tải…</p>;
  const { todo, numbers: n, daily, byType } = data;
  const tasks = [
    { count: todo.pendingPayments, text: 'đơn chuyển khoản chờ duyệt', to: '/admin/billing' },
    { count: todo.needsReview, text: 'bài cần người xem lại điểm', to: '/admin/reviews' },
    { count: todo.brokenQuestions, text: 'câu hỏi thiếu dữ liệu, học viên không làm được', to: '/admin/questions?broken=true' },
  ].filter((t) => t.count);
  const max = Math.max(1, ...daily.map((d) => d.attempts));
  const facts: [string, string][] = [
    ['Người dùng', num(n.users)], ['Học trong 7 ngày', num(n.activeWeek)], ['Bài làm trong 7 ngày', num(n.attemptsWeek)],
    ['Bài AI chấm trong 7 ngày', num(n.aiWeek)], ['Lượt thi thử trong 7 ngày', num(n.mocksWeek)], ['Câu hỏi đang dùng', num(n.questions)],
    ...(n.revenueMonth != null ? [['Doanh thu 30 ngày', vnd(n.revenueMonth)] as [string, string]] : []),
  ];

  return (
    <>
      <PageHeader title="Tổng quan" />
      <section aria-labelledby="todo" className="mb-8">
        <h2 id="todo" className="notebook-heading mb-3">Việc cần làm</h2>
        {tasks.length ? (
          <ul className="notebook-list">
            {tasks.map((t) => (
              <li key={t.to}><Link to={t.to} className="notebook-row"><b className="min-w-12 text-right font-display text-xl tabular-nums text-brand-primary">{num(t.count!)}</b><span className="flex-1">{t.text}</span><ArrowRight size={16} className="text-brand-primary" /></Link></li>
            ))}
          </ul>
        ) : <p className="card flex items-center gap-2 p-4 text-sm"><CheckCircle2 size={17} className="text-green-600" /> Không có việc nào đang chờ.</p>}
      </section>

      <section aria-labelledby="numbers" className="mb-8">
        <h2 id="numbers" className="notebook-heading mb-3">Số liệu</h2>
        <dl className="card grid grid-cols-2 gap-x-6 gap-y-5 p-5 sm:grid-cols-3 lg:grid-cols-4">
          {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-gray-600">{label}</dt><dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd></div>)}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="daily" className="card p-5">
          <h2 id="daily" className="mb-4 text-sm font-bold">Bài làm mỗi ngày, 14 ngày qua</h2>
          <ol className="flex h-36 items-end gap-1.5">
            {daily.map((d) => (
              <li key={d.day} className="flex h-full flex-1 flex-col justify-end gap-1 text-center" title={`${d.day}: ${d.attempts} bài, ${d.users} người`}>
                <span className="text-[10px] tabular-nums text-gray-600">{d.attempts || ''}</span>
                <span className="rounded-t bg-brand-primary" style={{ height: `${(d.attempts / max) * 75}%`, minHeight: d.attempts ? 3 : 1 }} />
                <span className="text-[10px] tabular-nums text-gray-500">{Number(d.day.slice(8))}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="types" className="card p-5">
          <h2 id="types" className="mb-4 text-sm font-bold">Dạng được làm nhiều, 30 ngày qua</h2>
          {!byType.length && <p className="text-sm text-gray-600">Chưa có bài làm.</p>}
          <ul className="space-y-2.5 text-sm">
            {byType.slice(0, 8).map((t) => (
              <li key={t.type} className="flex items-center gap-3">
                <span className="w-44 shrink-0 truncate">{QUESTION_TYPE_LABELS[t.type]}</span>
                <span className="h-2 flex-1 rounded-full bg-gray-100"><span className="block h-full rounded-full bg-brand-primary" style={{ width: `${(t.count / byType[0].count) * 100}%` }} /></span>
                <span className="w-10 text-right tabular-nums">{t.count}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
