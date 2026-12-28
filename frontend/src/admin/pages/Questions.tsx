import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Plus, Upload } from 'lucide-react';
import { errorText } from '../../api';
import { Button } from '../../components/ui';
import { QUESTION_TYPE_LABELS, SKILL_TYPES, type QuestionType } from '../../types';
import { get, type AdminQuestion, type Page } from '../api';
import { parseGaps, toDraft } from '../questionDraft';
import { DataTable, Notice, PageHeader, Pick, Problems, SearchBox, useAdminQuery, useListState } from '../ui';

/** Skill first: "MC, Choose Multiple Answers" exists in both Reading and Listening. */
export const typeName = (t: QuestionType) => `${t[0]}${t.split('_')[0].slice(1).toLowerCase()}: ${QUESTION_TYPE_LABELS[t]}`;
export const TYPE_OPTIONS = Object.values(SKILL_TYPES).flat().map((t) => [t, typeName(t)] as [string, string]);

const preview = (q: AdminQuestion) => {
  const d = toDraft(q);
  const gaps = parseGaps(d.gapText).map((p) => ('answer' in p ? '___' : p.text)).join('');
  const text = d.title || d.content || gaps || d.choices.map((c) => c.text).join(' / ') || d.transcript;
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
};

export default function Questions() {
  const { value, set, all } = useListState();
  const query = useAdminQuery<Page<AdminQuestion>>('questions', all);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const exportAll = async () => {
    setBusy(true); setError('');
    try {
      const { page: _page, limit: _limit, ...filters } = all;
      const rows = await get<unknown[]>('questions/export', filters);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }));
      a.download = `pte-questions-${rows.length}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { setError(errorText(e, 'Chưa xuất được tệp.')); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Câu hỏi">
        <Button size="sm" variant="ghost" loading={busy} onClick={exportAll}><Download size={15} /> Xuất {query.data ? query.data.total.toLocaleString('vi-VN') : ''} câu</Button>
        <Link to="/admin/questions/import" className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 px-3 py-1.5 text-xs font-extrabold text-gray-600 hover:text-brand-gold"><Upload size={15} /> Nhập tệp</Link>
        <Link to="/admin/questions/new" className="inline-flex items-center gap-2 rounded-2xl bg-brand-primary px-3 py-1.5 text-xs font-extrabold text-white hover:bg-brand-orange"><Plus size={15} /> Thêm câu</Link>
      </PageHeader>
      <Notice>{error}</Notice>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder="Tìm mã, tiêu đề, nội dung" />
        <Pick label="Mọi dạng" value={value('type')} onChange={(type) => set({ type })} options={TYPE_OPTIONS} />
        <Pick label="Mọi độ khó" value={value('level')} onChange={(level) => set({ level })} options={[['Easy', 'Dễ'], ['Medium', 'Trung bình'], ['Hard', 'Khó']]} />
        <Pick label="Đang dùng" value={value('archived') ? 'archived' : value('broken') ? 'broken' : ''} onChange={(v) => set({ archived: v === 'archived' ? 'true' : '', broken: v === 'broken' ? 'true' : '' })}
          options={[['broken', 'Thiếu dữ liệu'], ['archived', 'Đã cất']]} />
      </div>
      <DataTable query={query} onPage={(page) => set({ page })} to={(q) => `/admin/questions/${q.id}`} empty="Không có câu nào khớp." columns={[
        { head: 'Mã', cell: (q) => q.code },
        { head: 'Dạng', cell: (q) => typeName(q.type) },
        { head: 'Nội dung', cell: (q) => <span className="text-gray-700">{preview(q)}</span> },
        { head: 'Độ khó', cell: (q) => <span className="whitespace-nowrap">{{ Easy: 'Dễ', Medium: 'Trung bình', Hard: 'Khó' }[q.level]}</span> },
        { head: 'Tình trạng', cell: (q) => (q.problems.length ? <Problems list={q.problems} /> : 'Đủ') },
      ]} />
    </>
  );
}
