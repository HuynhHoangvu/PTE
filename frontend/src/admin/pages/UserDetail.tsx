import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorText } from '../../api';
import { Button, ConfirmModal } from '../../components/ui';
import { useAuthStore } from '../../stores/authStore';
import { send, type AdminUser, type UserDetail as Detail } from '../api';
import { Field, inputClass, Notice, PageHeader, useAction, useAdminQuery, when } from '../ui';
import { reasonName } from './Billing';
import { roleName, ROLES } from './Users';

type Ask = { title: string; message: string; label: string; danger?: boolean; run: () => void };

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user?.id);
  const { data, error } = useAdminQuery<Detail>(`users/${id}`);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [password, setPassword] = useState('');
  const update = useAction((v: { role?: string; isActive?: boolean; password?: string }) => send<AdminUser>('patch', `users/${id}`, v), () => setPassword(''));
  const remove = useAction(() => send('delete', `users/${id}`), () => navigate('/admin/users', { replace: true }));
  if (error) return <Notice>{errorText(error)}</Notice>;
  if (!data) return <p role="status" className="text-sm text-gray-600">Đang tải…</p>;
  const { user: u, stats, ledger, mocks } = data;
  const self = u.id === me;
  const premium = u.plan === 'premium' && (!u.premiumUntil || new Date(u.premiumUntil) > new Date());
  const unlimited = u.role !== 'user' || premium;

  return (
    <>
      <PageHeader title={u.fullName} back="/admin/users" note={<>{u.email}. {roleName(u.role)}. {u.isActive ? 'Đang hoạt động' : <b className="text-red-700">Đã khóa</b>}</>}>
        <Link to={`/admin/reviews?view=all&search=${encodeURIComponent(u.email)}`} className="px-2 text-sm font-semibold text-brand-primary hover:underline">Xem bài làm</Link>
      </PageHeader>
      <Notice>{update.message ?? remove.message}</Notice>
      {update.isSuccess && <Notice tone="ok">Đã lưu.</Notice>}

      <dl className="card mb-5 grid grid-cols-2 gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-4">
        {[['Bài đã làm', stats.totalAttempts], ['Điểm ước tính TB', stats.avgScore != null ? `${Math.round(stats.avgScore)}/90` : '—'], ['Đăng ký', when(u.createdAt)], ['Học lần cuối', when(u.lastActiveAt)],
          ...Object.entries(stats.skillStats).map(([k, v]) => [k[0] + k.slice(1).toLowerCase(), `${v.avgScore != null ? Math.round(v.avgScore) : '—'} (${v.count} bài)`])].map(([k, v]) => (
          <div key={k}><dt className="text-xs text-gray-600">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="card space-y-4 p-5">
          <h2 className="notebook-heading">Lượt chấm AI</h2>
          <p className="font-display text-3xl font-extrabold text-brand-primary">{unlimited ? 'Không giới hạn' : u.scoringCredits}</p>
          {unlimited && <p className="text-sm text-gray-600">{premium ? `Premium ${u.premiumUntil ? `đến ${when(u.premiumUntil)}` : 'không thời hạn'}.` : 'Giáo viên và quản trị không bị trừ lượt.'} Số dư: {u.scoringCredits}.</p>}
          <Adjust id={u.id} />
          {ledger.length > 0 && (
            <ul className="max-h-72 divide-y divide-gray-100 overflow-y-auto text-sm">
              {ledger.map((e) => <li key={e.id} className="flex gap-3 py-2"><span className="flex-1">{reasonName(e.reason)}{e.note && `: ${e.note}`}<span className="block text-xs text-gray-500">{when(e.createdAt)}</span></span><b className="tabular-nums">{e.delta > 0 ? '+' : ''}{e.delta}</b><span className="w-14 text-right text-xs tabular-nums text-gray-500">còn {e.balance}</span></li>)}
            </ul>
          )}
        </section>

        <div className="space-y-5">
          <section className="card space-y-4 p-5">
            <h2 className="notebook-heading">Tài khoản</h2>
            <Field label="Vai trò" hint={self ? 'Bạn không tự bỏ quyền của mình được.' : undefined}>
              <select value={u.role} disabled={self} className={inputClass} onChange={(e) => {
                const role = e.target.value;
                setAsk({ title: `Đổi thành ${roleName(role)}?`, message: role === 'admin' ? 'Người này sẽ quản lý được mọi tài khoản và đơn hàng.' : `${u.fullName} sẽ có quyền của ${roleName(role).toLowerCase()} ngay.`, label: 'Đổi vai trò', run: () => update.mutate({ role }) });
              }}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </Field>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); update.mutate({ password }); }}>
              <Field label="Đặt mật khẩu mới" className="flex-1"><input type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} /></Field>
              <Button type="submit" size="sm" variant="ghost" className="py-2.5">Đặt lại</Button>
            </form>
            {!self && (
              <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                {u.isActive
                  ? <Button size="sm" variant="ghost" onClick={() => setAsk({ title: 'Khóa tài khoản này?', message: 'Người này bị đăng xuất ngay và không đăng nhập lại được. Dữ liệu vẫn giữ nguyên.', label: 'Khóa', danger: true, run: () => update.mutate({ isActive: false }) })}>Khóa tài khoản</Button>
                  : <Button size="sm" variant="ghost" onClick={() => update.mutate({ isActive: true })}>Mở khóa</Button>}
                <Button size="sm" variant="ghost" className="!text-red-700" onClick={() => setAsk({ title: 'Xóa vĩnh viễn?', message: `Xóa ${u.email} cùng ${stats.totalAttempts} bài làm, lịch sử thi và đơn hàng. Không khôi phục được. Nếu chỉ muốn chặn, hãy khóa.`, label: 'Xóa vĩnh viễn', danger: true, run: () => remove.mutate() })}>Xóa tài khoản</Button>
              </div>
            )}
          </section>
          <section className="card p-5">
            <h2 className="notebook-heading mb-3">Thi thử</h2>
            {!mocks.length && <p className="text-sm text-gray-600">Chưa thi lần nào.</p>}
            <ul className="divide-y divide-gray-100 text-sm">
              {mocks.map((m) => <li key={m.id}><Link to={`/admin/reviews/mock/${m.id}`} className="flex gap-3 py-2 hover:text-brand-primary"><span className="flex-1">{m.mockTest?.title}<span className="block text-xs text-gray-500">{when(m.createdAt)}</span></span><b>{m.totalScore != null ? `${Math.round(m.totalScore)}/90` : m.status === 'COMPLETED' ? 'Chưa chấm xong' : 'Đang làm'}</b></Link></li>)}
            </ul>
          </section>
        </div>
      </div>
      <ConfirmModal isOpen={!!ask} title={ask?.title ?? ''} message={ask?.message} confirmLabel={ask?.label} danger={!!ask?.danger} onConfirm={() => { ask?.run(); setAsk(null); }} onCancel={() => setAsk(null)} />
    </>
  );
}

function Adjust({ id }: { id: string }) {
  const [delta, setDelta] = useState('');
  const [note, setNote] = useState('');
  // The same id is sent until the change succeeds, so a repeated click or a lost reply counts once.
  const [requestId, setRequestId] = useState(newId);
  const run = useAction(() => send('post', `users/${id}/credits`, { delta: Number(delta), note, requestId }), () => { setDelta(''); setNote(''); setRequestId(newId()); });
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run.mutate(); }}>
      <Notice>{run.message}</Notice>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Cộng hoặc trừ" className="w-32"><input type="number" required step={1} min={-10000} max={10000} placeholder="+5 hoặc -5" value={delta} onChange={(e) => { setDelta(e.target.value); setRequestId(newId()); }} className={inputClass} /></Field>
        <Field label="Lý do" className="min-w-40 flex-1"><input required minLength={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></Field>
        <Button type="submit" size="sm" className="py-2.5" loading={run.isPending} disabled={!Number(delta) || run.isPending}>Lưu</Button>
      </div>
    </form>
  );
}

/** crypto.randomUUID needs https; the admin may be opened over http on a local network. */
function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
