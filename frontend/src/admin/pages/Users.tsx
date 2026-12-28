import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Badge, Button } from '../../components/ui';
import { send, type AdminUser, type Page } from '../api';
import { DataTable, Field, inputClass, Notice, PageHeader, PersonCell, Pick, SearchBox, useAction, useAdminQuery, useListState, when } from '../ui';

export const ROLES: [string, string][] = [['user', 'Học viên'], ['teacher', 'Giáo viên'], ['admin', 'Quản trị']];
export const roleName = (r?: string) => ROLES.find(([v]) => v === r)?.[1] ?? 'Học viên';

export default function Users() {
  const { value, set, all } = useListState();
  const query = useAdminQuery<Page<AdminUser>>('users', all);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader title="Người dùng"><Button size="sm" onClick={() => setAdding(!adding)}><Plus size={15} /> Thêm người dùng</Button></PageHeader>
      {adding && <NewUser />}
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder="Tìm tên hoặc email" />
        <Pick label="Mọi vai trò" value={value('role')} onChange={(role) => set({ role })} options={ROLES} />
        <Pick label="Mọi trạng thái" value={value('active')} onChange={(active) => set({ active })} options={[['true', 'Đang hoạt động'], ['false', 'Đã khóa']]} />
        <Pick label="Mới đăng ký trước" value={value('sort')} onChange={(sort) => set({ sort })} options={[['lastActiveAt', 'Vừa học gần đây'], ['totalAttempts', 'Làm nhiều bài'], ['averageScore', 'Điểm cao'], ['scoringCredits', 'Còn nhiều lượt']]} />
      </div>
      <DataTable query={query} onPage={(page) => set({ page })} to={(u) => `/admin/users/${u.id}`} empty="Không có ai khớp." columns={[
        { head: 'Tên', cell: (u) => <PersonCell user={u} /> },
        { head: 'Vai trò', cell: (u) => <>{roleName(u.role)} {!u.isActive && <Badge color="red">Đã khóa</Badge>}</> },
        { head: 'Lượt chấm', right: true, cell: (u) => (u.role === 'user' ? u.scoringCredits : 'Không giới hạn') },
        { head: 'Bài đã làm', right: true, cell: (u) => u.totalAttempts },
        { head: 'Điểm TB', right: true, cell: (u) => (u.averageScore > 0 ? Math.round(u.averageScore) : '—') },
        { head: 'Học lần cuối', cell: (u) => when(u.lastActiveAt) },
      ]} />
    </>
  );
}

function NewUser() {
  const navigate = useNavigate();
  const [f, setF] = useState({ email: '', fullName: '', password: '', role: 'user' });
  const create = useAction(() => send<AdminUser>('post', 'users', f), (u) => navigate(`/admin/users/${u.id}`));
  const input = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }), className: inputClass, required: true });
  return (
    <form className="card mb-5 grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
      <Field label="Họ tên"><input {...input('fullName')} maxLength={100} /></Field>
      <Field label="Email"><input {...input('email')} type="email" autoComplete="off" /></Field>
      <Field label="Mật khẩu ban đầu" hint="Ít nhất 8 ký tự."><input {...input('password')} type="password" minLength={8} maxLength={72} autoComplete="new-password" /></Field>
      <Field label="Vai trò"><select {...input('role')}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <div className="sm:col-span-2"><Notice>{create.message}</Notice><Button type="submit" size="sm" loading={create.isPending}>Tạo tài khoản</Button></div>
    </form>
  );
}
