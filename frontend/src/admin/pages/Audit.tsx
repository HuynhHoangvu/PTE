import type { AuditRow, Page } from '../api';
import { DataTable, PageHeader, SearchBox, useAdminQuery, useListState, when } from '../ui';

const ACTION: Record<string, string> = {
  'question.create': 'Thêm câu hỏi', 'question.update': 'Sửa câu hỏi', 'question.import': 'Nhập câu hỏi', 'question.archive': 'Cất câu hỏi', 'question.restore': 'Dùng lại câu hỏi',
  'mock.create': 'Tạo đề', 'mock.update': 'Sửa đề', 'mock.archive': 'Cất đề', 'mock.restore': 'Dùng lại đề', 'score.edit': 'Sửa điểm', 'score.rescore': 'Cho chấm lại',
  'user.create': 'Tạo tài khoản', 'user.update': 'Sửa tài khoản', 'user.delete': 'Xóa tài khoản', 'user.credits': 'Chỉnh lượt chấm',
  'pack.create': 'Thêm gói', 'pack.update': 'Sửa gói', 'payment.verify': 'Duyệt đơn', 'payment.reject': 'Từ chối đơn',
};

export default function Audit() {
  const { value, set, all } = useListState();
  const query = useAdminQuery<Page<AuditRow>>('audit', all);
  return (
    <>
      <PageHeader title="Nhật ký" note="Mọi thay đổi do giáo viên và quản trị thực hiện." />
      <div className="mb-4 flex"><SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder="Tìm email hoặc đối tượng" /></div>
      <DataTable query={query} onPage={(page) => set({ page })} empty="Chưa có thay đổi nào." columns={[
        { head: 'Việc', cell: (l) => <b>{ACTION[l.action] ?? l.action}</b> },
        { head: 'Đối tượng', cell: (l) => <span className="break-all">{l.target}</span> },
        { head: 'Người làm', cell: (l) => <span className="break-all">{l.actorEmail}</span> },
        { head: 'Chi tiết', cell: (l) => <code className="break-all text-xs text-gray-600">{l.detail ? JSON.stringify(l.detail) : ''}</code> },
        { head: 'Lúc', cell: (l) => when(l.createdAt) },
      ]} />
    </>
  );
}
