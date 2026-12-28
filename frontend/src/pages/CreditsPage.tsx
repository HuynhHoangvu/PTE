import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Check } from 'lucide-react';
import { errorText, paymentsApi } from '../api';
import { MainLayout } from '../components/layout/Sidebar';
import { Button, ConfirmModal } from '../components/ui';
import { canBuyHere, useCredits } from '../hooks/useCredits';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { MobileBackHeader } from '../mobile/layout/MobileShell';
import { useTranslation } from '../stores/languageStore';
import type { Payment } from '../types';
import { useNavigate } from 'react-router-dom';

const vnd = (n: number) => `${n.toLocaleString('vi-VN')} đ`;
const when = (s: string) => new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

function useText() {
  const vi = useTranslation().language === 'vi';
  return (a: string, b: string) => (vi ? a : b);
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = React.useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* the value is on screen */ }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="flex items-center gap-2 text-right font-semibold">
        {value}
        <button type="button" onClick={copy} className="rounded p-1.5 text-brand-primary hover:bg-brand-mint" aria-label={`Copy ${label}`}>{done ? <Check size={15} /> : <Copy size={15} />}</button>
      </dd>
    </div>
  );
}

function Shop() {
  const L = useText();
  const qc = useQueryClient();
  const { data: shop, isError } = useQuery({ queryKey: ['shop'], queryFn: paymentsApi.shop });
  // An order is approved by hand, so the page checks for the result while it is open.
  const { data: orders = [] } = useQuery({
    queryKey: ['payments'], queryFn: paymentsApi.mine,
    refetchInterval: (q) => (q.state.data?.some((p) => p.status === 'pending') ? 15_000 : false),
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['payments'] }); };
  const order = useMutation({ mutationFn: paymentsApi.order, onSuccess: refresh });
  const cancel = useMutation({ mutationFn: paymentsApi.cancel, onSettled: refresh });
  const [cancelling, setCancelling] = React.useState<Payment | null>(null);
  const pending = orders.filter((p) => p.status === 'pending');
  const verified = orders.filter((p) => p.status === 'verified').length;
  React.useEffect(() => { if (verified) { qc.invalidateQueries({ queryKey: ['credits'] }); qc.invalidateQueries({ queryKey: ['ledger'] }); } }, [verified, qc]);
  const error = order.error ?? cancel.error;

  return (
    <>
      {pending.map((p) => (
        <section key={p.id} className="card space-y-3 p-5" aria-label={p.planName}>
          <h2 className="notebook-heading">{L('Chuyển khoản để nhận lượt', 'Transfer to get your credits')}</h2>
          <p className="text-sm text-gray-600">{p.planName}{p.credits ? `, ${p.credits} ${L('lượt chấm', 'scores')}` : ''}. {L('Admin kiểm tra rồi cộng lượt. Ghi đúng nội dung để được duyệt nhanh.', 'An admin checks the transfer, then adds the credits. Use the exact message.')}</p>
          <dl className="divide-y divide-gray-100">
            {shop?.bank && <>
              <CopyRow label={L('Ngân hàng', 'Bank')} value={shop.bank.name} />
              <CopyRow label={L('Số tài khoản', 'Account')} value={shop.bank.account} />
              <CopyRow label={L('Chủ tài khoản', 'Holder')} value={shop.bank.holder} />
            </>}
            <CopyRow label={L('Số tiền', 'Amount')} value={vnd(p.amountVnd)} />
            <CopyRow label={L('Nội dung', 'Message')} value={p.transferContent} />
          </dl>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-amber-800">{L('Đang chờ duyệt', 'Waiting for approval')}</p>
            <Button size="sm" variant="ghost" onClick={() => setCancelling(p)}>{L('Hủy đơn', 'Cancel order')}</Button>
          </div>
        </section>
      ))}

      <section aria-labelledby="packs">
        <h2 id="packs" className="notebook-heading mb-3">{L('Mua thêm lượt', 'Buy more')}</h2>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{errorText(error)}</p>}
        {isError && <p className="card p-5 text-sm text-gray-600">{L('Chưa tải được các gói. Thử tải lại trang.', 'Could not load the packs. Reload the page.')}</p>}
        {shop && !shop.packs.length && <p className="card p-5 text-sm text-gray-600">{L('Chưa mở bán. Bạn vẫn luyện trắc nghiệm, điền từ và chính tả miễn phí.', 'Not on sale yet. Multiple choice, blanks and dictation stay free.')}</p>}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shop?.packs.map((k) => (
            <li key={k.id} className="card flex flex-col gap-1 p-5">
              <h3 className="text-sm font-semibold text-gray-700">{k.name}</h3>
              <p className="font-display text-2xl font-extrabold text-brand-primary">{k.credits} {L('lượt', 'scores')}</p>
              <p className="mb-3 text-sm text-gray-700">{vnd(k.amountVnd)}</p>
              <Button size="sm" className="mt-auto" disabled={order.isPending} onClick={() => order.mutate(k.id)}>{L('Tạo đơn', 'Order')}</Button>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmModal
        isOpen={!!cancelling}
        title={L('Hủy đơn này?', 'Cancel this order?')}
        message={L('Nếu bạn đã chuyển khoản, đừng hủy. Hãy chờ admin duyệt.', 'If you already paid, keep the order and wait.')}
        confirmLabel={L('Hủy đơn', 'Cancel order')} cancelLabel={L('Giữ lại', 'Keep')}
        onConfirm={() => { cancel.mutate(cancelling!.id); setCancelling(null); }}
        onCancel={() => setCancelling(null)}
      />
    </>
  );
}

const REASON: Record<string, [string, string]> = {
  score: ['Chấm bài', 'Scoring'], refund: ['Hoàn lượt', 'Refund'],
  purchase: ['Mua lượt', 'Purchase'], admin: ['Admin điều chỉnh', 'Adjusted by admin'],
};

function CreditsContent() {
  const L = useText();
  const credits = useCredits();
  const { data: ledger = [] } = useQuery({ queryKey: ['ledger'], queryFn: paymentsApi.history, staleTime: 0 });
  return (
    <div className="notebook-page space-y-6">
      <header className="study-hero p-5 sm:p-6">
        <h1 className="text-sm font-semibold text-gray-700">{L('Lượt chấm AI còn lại', 'AI scores left')}</h1>
        <p className="font-display text-4xl font-extrabold tabular-nums text-brand-primary">{credits ? (credits.unlimited ? L('Không giới hạn', 'Unlimited') : credits.credits) : '—'}</p>
        <p className="mt-2 max-w-xl text-sm text-gray-700">{L('Mỗi câu Speaking, Writing hoặc Summarize Spoken Text dùng 1 lượt. Các câu khác miễn phí. Chấm lỗi thì được hoàn lượt.', 'Each Speaking, Writing or Summarize Spoken Text answer uses one. Everything else is free. Failed scoring is refunded.')}</p>
      </header>
      {canBuyHere && !credits?.unlimited && <Shop />}
      {ledger.length > 0 && (
        <section aria-labelledby="ledger">
          <h2 id="ledger" className="notebook-heading mb-3">{L('Lịch sử lượt chấm', 'History')}</h2>
          <ul className="notebook-list">
            {ledger.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">{REASON[e.reason] ? L(...REASON[e.reason]) : e.reason}<span className="block text-xs text-gray-500">{when(e.createdAt)}</span></span>
                <b className={e.delta > 0 ? 'text-green-700' : 'text-gray-700'}>{e.delta > 0 ? '+' : ''}{e.delta}</b>
                <span className="w-16 text-right text-xs tabular-nums text-gray-500">{L('còn', 'left')} {e.balance}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function CreditsPage() {
  const L = useText();
  const navigate = useNavigate();
  if (useMediaQuery('(min-width: 1024px)')) return <MainLayout><CreditsContent /></MainLayout>;
  return (
    <div className="mobile-page-full bg-brand-cream">
      <MobileBackHeader title={L('Lượt chấm AI', 'AI scores')} onBack={() => navigate(-1)} />
      <div className="practice-mobile-body"><CreditsContent /></div>
    </div>
  );
}
