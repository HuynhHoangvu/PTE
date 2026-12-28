import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Badge } from '../../components/ui';
import type { AdminTest, Page } from '../api';
import { DataTable, PageHeader, Pick, SearchBox, useAdminQuery, useListState } from '../ui';

export default function MockTests() {
  const { value, set, all } = useListState();
  const query = useAdminQuery<Page<AdminTest>>('mock-tests', all);
  const broken = (t: AdminTest) => t.items.filter((i) => i.problems.length).length;
  return (
    <>
      <PageHeader title="Đề thi thử"><Link to="/admin/mock-tests/new" className="btn-yellow !min-h-0 gap-2 px-4 py-2 text-sm"><Plus size={15} /> Tạo đề</Link></PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder="Tìm mã hoặc tên đề" />
        <Pick label="Đang dùng" value={value('archived')} onChange={(archived) => set({ archived })} options={[['true', 'Đã cất']]} />
      </div>
      <DataTable query={query} onPage={(page) => set({ page })} to={(t) => `/admin/mock-tests/${t.id}`} empty="Chưa có đề nào." columns={[
        { head: 'Đề', cell: (t) => <>{t.title}<span className="block text-xs font-normal text-gray-500">{t.code}</span></> },
        { head: 'Hiện với học viên', cell: (t) => <Badge color={t.isActive ? 'green' : 'gray'}>{t.isActive ? 'Đang mở' : 'Nháp'}</Badge> },
        { head: 'Số câu', right: true, cell: (t) => t.items.length },
        { head: 'Thời gian', right: true, cell: (t) => `${t.durationMinutes} phút` },
        { head: 'Lượt chấm', right: true, cell: (t) => t.creditsNeeded },
        { head: 'Cần xem', cell: (t) => [broken(t) && `${broken(t)} câu lỗi`, t.structure.length && `${t.structure.length} dạng lệch số câu`].filter(Boolean).join(', ') || 'Không' },
      ]} />
    </>
  );
}
