import { clsx } from 'clsx';
import { Badge } from '../../components/ui';
import type { Attempt } from '../../types';
import type { MockRow, Page, ReviewRow } from '../api';
import { DataTable, PageHeader, PersonCell, Pick, SearchBox, useAdminQuery, useListState, when } from '../ui';
import { typeName, TYPE_OPTIONS } from './Questions';

const VIEWS = [['', 'Cần xem lại'], ['all', 'Tất cả bài'], ['reviewed', 'Đã sửa'], ['mocks', 'Bài thi thử']];

export function AttemptStatusBadge({ a }: { a: Pick<Attempt, 'status' | 'scoredBy'> }) {
  if (a.status === 'ERROR') return <Badge color="red">Chấm lỗi</Badge>;
  if (a.status === 'UNSCORED') return <Badge color="gray">Chưa chấm, hết lượt</Badge>;
  if (a.status !== 'SCORED') return <Badge color="yellow">Đang chấm</Badge>;
  return { offline: <Badge color="orange">Ước lượng thô</Badge>, human: <Badge color="indigo">Người sửa</Badge>, ai: <Badge color="green">AI chấm</Badge>, code: <Badge color="green">Chấm theo đáp án</Badge> }[a.scoredBy ?? 'code'];
}

export default function Reviews() {
  const { value, set, all } = useListState();
  const { view = '', ...params } = all;
  const mocks = view === 'mocks';
  const attempts = useAdminQuery<Page<ReviewRow>>('reviews', { ...params, view: view || 'attention' }, { enabled: !mocks });
  const tests = useAdminQuery<Page<MockRow>>('reviews/mocks', params, { enabled: mocks });
  return (
    <>
      <PageHeader title="Bài làm và điểm" note="Mục cần xem lại gồm bài chấm lỗi, bài chỉ ước lượng thô và bài AI không trích được bằng chứng." />
      <div className="mb-4 flex flex-wrap gap-1 border-b border-gray-200" role="tablist">
        {VIEWS.map(([v, label]) => <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => set({ view: v, type: '' })}
          className={clsx('-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold', view === v ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-600')}>{label}</button>)}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder={mocks ? 'Tìm học viên hoặc mã đề' : 'Tìm học viên hoặc mã câu'} />
        {!mocks && <Pick label="Mọi dạng" value={value('type')} onChange={(type) => set({ type })} options={TYPE_OPTIONS} />}
      </div>
      {mocks ? (
        <DataTable query={tests} onPage={(page) => set({ page })} to={(m) => `/admin/reviews/mock/${m.id}`} empty="Chưa có bài thi thử nào." columns={[
          { head: 'Học viên', cell: (m) => <PersonCell user={m.user} /> },
          { head: 'Đề', cell: (m) => m.mockTest?.title },
          { head: 'Trạng thái', cell: (m) => (m.status !== 'COMPLETED' ? 'Đang làm' : m.totalScore == null ? 'Chưa chấm xong' : 'Đã chấm') },
          { head: 'Ước tính', right: true, cell: (m) => (m.totalScore != null ? `${Math.round(m.totalScore)}/90` : '—') },
          { head: 'Ngày làm', cell: (m) => when(m.createdAt) },
        ]} />
      ) : (
        <DataTable query={attempts} onPage={(page) => set({ page })} to={(a) => `/admin/reviews/${a.id}`} empty={view ? 'Không có bài nào khớp.' : 'Không có bài nào cần xem lại.'} columns={[
          { head: 'Học viên', cell: (a) => <PersonCell user={a.user} /> },
          { head: 'Câu', cell: (a) => <>{a.question.code}<span className="block text-xs text-gray-500">{typeName(a.question.type)}</span></> },
          { head: 'Trạng thái', cell: (a) => <AttemptStatusBadge a={a} /> },
          { head: 'Điểm', right: true, cell: (a) => (a.totalScore != null && a.maxScore ? `${a.totalScore}/${a.maxScore}` : '—') },
          { head: 'Lúc làm', cell: (a) => when(a.createdAt) },
        ]} />
      )}
    </>
  );
}
