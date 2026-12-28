import { useState } from 'react';
import { clsx } from 'clsx';
import { Badge, Button, ConfirmModal } from '../../components/ui';
import type { CreditPack } from '../../types';
import { send, type LedgerRow, type Packs, type Page, type PaymentRow } from '../api';
import { DataTable, Field, inputClass, Notice, PageHeader, PersonCell, Pick, SearchBox, useAction, useAdminQuery, useListState, vnd, when } from '../ui';

export const reasonName = (r: string) => ({ score: 'Chấm bài', refund: 'Hoàn lượt', purchase: 'Mua lượt', admin: 'Quản trị chỉnh' }[r] ?? r);
const TABS = [['', 'Đơn hàng'], ['packs', 'Gói bán'], ['ledger', 'Lịch sử lượt']];

export default function Billing() {
  const { value, set } = useListState();
  const tab = value('tab');
  const packs = useAdminQuery<Packs>('billing/packs');
  return (
    <>
      <PageHeader title="Bán lượt chấm" />
      {packs.data && !packs.data.bankReady && <Notice tone="warn">Chưa bán được: máy chủ chưa có tài khoản nhận tiền. Đặt BANK_NAME, BANK_ACCOUNT và BANK_HOLDER trong biến môi trường.</Notice>}
      {packs.data?.bankReady && !packs.data.packs.some((p) => p.isActive) && <Notice tone="warn">Chưa có gói nào đang bán. Thêm gói ở mục Gói bán.</Notice>}
      <div className="mb-4 flex flex-wrap gap-1 border-b border-gray-200" role="tablist">
        {TABS.map(([v, label]) => <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => set({ tab: v, search: '', status: '' })}
          className={clsx('-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold', tab === v ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-600')}>{label}</button>)}
      </div>
      {tab === 'packs' ? <PackList packs={packs.data?.packs ?? []} /> : tab === 'ledger' ? <Ledger /> : <Payments />}
    </>
  );
}

function Payments() {
  const { value, set } = useListState();
  const status = value('status') || 'pending';
  const query = useAdminQuery<Page<PaymentRow>>('billing/payments', { status: status === 'all' ? undefined : status, search: value('search') || undefined, page: value('page') || undefined });
  const [ask, setAsk] = useState<{ p: PaymentRow; approve: boolean } | null>(null);
  const [note, setNote] = useState('');
  const act = useAction(({ p, approve }: { p: PaymentRow; approve: boolean }) => send('post', `billing/payments/${p.id}/${approve ? 'verify' : 'reject'}`, approve ? undefined : { note }), () => setNote(''));
  return (
    <>
      <Notice>{act.message}</Notice>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder="Tìm nội dung chuyển khoản hoặc email" />
        <Pick label="Chờ duyệt" value={value('status')} onChange={(s) => set({ status: s })} options={[['verified', 'Đã duyệt'], ['rejected', 'Đã từ chối'], ['all', 'Tất cả']]} />
      </div>
      <DataTable query={query} onPage={(page) => set({ page })} empty={status === 'pending' ? 'Không có đơn nào chờ duyệt.' : 'Không có đơn nào.'} columns={[
        { head: 'Nội dung chuyển khoản', cell: (p) => <b className="font-mono">{p.transferContent}</b> },
        { head: 'Số tiền', right: true, cell: (p) => <b>{vnd(p.amountVnd)}</b> },
        { head: 'Gói', cell: (p) => <>{p.planName}{p.credits ? `, ${p.credits} lượt` : ''}</> },
        { head: 'Người mua', cell: (p) => <PersonCell user={p.user} /> },
        { head: 'Tạo lúc', cell: (p) => when(p.createdAt) },
        { head: 'Xử lý', cell: (p) => (p.status === 'pending'
          ? <span className="inline-flex gap-2"><Button size="sm" disabled={act.isPending} onClick={() => setAsk({ p, approve: true })}>Duyệt</Button><Button size="sm" variant="ghost" disabled={act.isPending} onClick={() => setAsk({ p, approve: false })}>Từ chối</Button></span>
          : <><Badge color={p.status === 'verified' ? 'green' : 'gray'}>{p.status === 'verified' ? 'Đã duyệt' : 'Đã từ chối'}</Badge>{p.adminNote && <span className="block text-xs text-gray-500">{p.adminNote}</span>}</>) },
      ]} />
      <ConfirmModal isOpen={!!ask?.approve} danger={false} title={`Đã nhận ${ask ? vnd(ask.p.amountVnd) : ''}?`} message={ask ? `Kiểm tra sao kê có nội dung ${ask.p.transferContent}. Duyệt xong, ${ask.p.user.fullName} được cộng ${ask.p.credits ?? 0} lượt ngay.` : ''} confirmLabel="Đã nhận, duyệt"
        onConfirm={() => { act.mutate(ask!); setAsk(null); }} onCancel={() => setAsk(null)} />
      {ask && !ask.approve && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <form role="dialog" aria-label="Từ chối đơn" className="card w-full max-w-md space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); act.mutate(ask); setAsk(null); }}>
            <h2 className="notebook-heading">Từ chối đơn {ask.p.transferContent}?</h2>
            <Field label="Lý do gửi người mua" hint="Có thể để trống."><input autoFocus maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></Field>
            <div className="flex justify-end gap-2"><Button type="button" size="sm" variant="ghost" onClick={() => setAsk(null)}>Quay lại</Button><Button type="submit" size="sm">Từ chối đơn</Button></div>
          </form>
        </div>
      )}
    </>
  );
}

function PackList({ packs }: { packs: CreditPack[] }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">Bạn tự đặt tên, số lượt và giá. Đơn đã tạo giữ giá lúc đặt.</p>
      {packs.map((p) => <PackForm key={p.id} pack={p} />)}
      <PackForm key={`new-${packs.length}`} />
    </div>
  );
}

function PackForm({ pack }: { pack?: CreditPack }) {
  const [f, setF] = useState({ name: pack?.name ?? '', credits: String(pack?.credits ?? ''), amountVnd: String(pack?.amountVnd ?? ''), sortOrder: String(pack?.sortOrder ?? 0), isActive: pack?.isActive ?? true });
  const save = useAction(() => send(pack ? 'put' : 'post', pack ? `billing/packs/${pack.id}` : 'billing/packs', { name: f.name, credits: Number(f.credits), amountVnd: Number(f.amountVnd), sortOrder: Number(f.sortOrder), isActive: f.isActive }));
  const input = (k: 'name' | 'credits' | 'amountVnd' | 'sortOrder') => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }), className: inputClass, required: true });
  const each = Number(f.amountVnd) / Number(f.credits);
  return (
    <form className="card p-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }} aria-label={pack ? pack.name : 'Gói mới'}>
      {!pack && <h2 className="notebook-heading mb-3">Thêm gói</h2>}
      <Notice>{save.message}</Notice>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Tên gói"><input {...input('name')} maxLength={60} /></Field>
        <Field label="Số lượt"><input {...input('credits')} type="number" min={1} max={10000} /></Field>
        <Field label="Giá (đồng)" hint={Number.isFinite(each) && each > 0 ? `${vnd(Math.round(each))} mỗi lượt` : undefined}><input {...input('amountVnd')} type="number" min={1000} step={1000} /></Field>
        <Field label="Thứ tự hiện"><input {...input('sortOrder')} type="number" min={0} max={1000} /></Field>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Đang bán</label>
        <span className="flex items-center gap-3">{save.isSuccess && <span role="status" className="text-sm text-green-700">Đã lưu</span>}<Button type="submit" size="sm" loading={save.isPending}>{pack ? 'Lưu' : 'Thêm gói'}</Button></span>
      </div>
    </form>
  );
}

function Ledger() {
  const { value, set } = useListState();
  const query = useAdminQuery<Page<LedgerRow>>('billing/ledger', { search: value('search') || undefined, page: value('page') || undefined });
  return (
    <>
      <div className="mb-4 flex"><SearchBox value={value('search')} onChange={(search) => set({ search })} placeholder="Tìm email, tên hoặc ghi chú" /></div>
      <DataTable query={query} onPage={(page) => set({ page })} empty="Chưa có thay đổi lượt nào." columns={[
        { head: 'Người dùng', cell: (e) => <PersonCell user={e.user} /> },
        { head: 'Lý do', cell: (e) => <>{reasonName(e.reason)}{e.note && <span className="block text-xs text-gray-500">{e.note}</span>}</> },
        { head: 'Thay đổi', right: true, cell: (e) => <b>{e.delta > 0 ? '+' : ''}{e.delta}</b> },
        { head: 'Còn lại', right: true, cell: (e) => e.balance },
        { head: 'Lúc', cell: (e) => when(e.createdAt) },
      ]} />
    </>
  );
}
