import React from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { clsx } from 'clsx';
import { errorText } from '../api';
import { Badge } from '../components/ui';
import { get, type Page, type Problem } from './api';

export const when = (s?: string | null) => (s ? new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
export const vnd = (n: number) => `${Number(n).toLocaleString('vi-VN')} đ`;
export const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-primary focus:outline-none disabled:bg-gray-100';

export const useAdminQuery = <T,>(path: string, params?: Record<string, any>, opts: { enabled?: boolean; refetchInterval?: any } = {}) =>
  useQuery<T>({ queryKey: ['admin', path, params], queryFn: () => get<T>(path, params), staleTime: 0, placeholderData: keepPreviousData, ...opts });

/** A change made by staff. Everything on the admin screens is read again afterwards. */
export function useAction<V = void, R = unknown>(run: (v: V) => Promise<R>, onDone?: (r: R, v: V) => void) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: run,
    onSuccess: (r, v) => { onDone?.(r, v); },
    onSettled: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
  return { ...m, message: m.error ? errorText(m.error) : null };
}

/** Filters and page number live in the address, so Back returns to the same list. */
export function useListState() {
  const [params, setParams] = useSearchParams();
  const value = (k: string) => params.get(k) ?? '';
  const set = (changes: Record<string, string>) => setParams((p) => {
    const next = new URLSearchParams(p);
    if (!('page' in changes)) next.delete('page');
    for (const [k, v] of Object.entries(changes)) v ? next.set(k, v) : next.delete(k);
    return next;
  }, { replace: true });
  return { value, set, all: Object.fromEntries(params) as Record<string, string> };
}

export function PageHeader({ title, back, children, note }: { title: React.ReactNode; back?: string; children?: React.ReactNode; note?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        {back && <Link to={back} className="mb-1 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-brand-primary"><ArrowLeft size={14} /> Quay lại</Link>}
        <h1 className="break-words font-display text-2xl font-extrabold text-brand-ink">{title}</h1>
        {note && <p className="mt-1 text-sm text-gray-600">{note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}

export function Notice({ tone = 'error', children }: { tone?: 'error' | 'warn' | 'ok'; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={clsx('mb-4 rounded-lg px-4 py-3 text-sm',
      tone === 'error' ? 'bg-red-50 text-red-800' : tone === 'warn' ? 'bg-amber-50 text-amber-900' : 'bg-green-50 text-green-800')}>
      {children}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="mb-1 block text-sm font-semibold text-gray-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [text, setText] = React.useState(value);
  const change = React.useRef(onChange);
  change.current = onChange;
  React.useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => change.current(text), 350);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <div className="relative min-w-52 flex-1">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={100} className={clsx(inputClass, 'pl-9')} />
    </div>
  );
}

export function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={clsx(inputClass, '!w-auto max-w-full')}>
      <option value="">{label}</option>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}

export interface Column<T> { head: string; cell: (row: T) => React.ReactNode; right?: boolean }

/** Table on wide screens, cards on phones. The first column names the row. */
export function DataTable<T extends { id: string }>({ query, columns, to, empty, onPage }: {
  query: { data?: Page<T>; isLoading: boolean; error: unknown }; columns: Column<T>[]; to?: (row: T) => string; empty: string; onPage: (page: string) => void;
}) {
  const { data, isLoading, error } = query;
  if (error) return <Notice>{errorText(error, 'Chưa tải được danh sách.')}</Notice>;
  if (isLoading || !data) return <p className="card p-6 text-sm text-gray-600" role="status">Đang tải…</p>;
  if (!data.data.length) return <p className="card p-6 text-sm text-gray-600">{empty}</p>;
  const [first, ...rest] = columns;
  const name = (row: T) => (to ? <Link to={to(row)} className="font-semibold text-brand-primary hover:underline">{first.cell(row)}</Link> : first.cell(row));
  const pages = Math.max(1, Math.ceil(data.total / data.limit));
  return (
    <>
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 text-xs text-gray-600">
            <tr>{columns.map((c) => <th key={c.head} className={clsx('px-4 py-3 font-semibold', c.right && 'text-right')}>{c.head}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.data.map((row) => (
              <tr key={row.id} className="align-top hover:bg-gray-50">
                <td className="px-4 py-3">{name(row)}</td>
                {rest.map((c) => <td key={c.head} className={clsx('px-4 py-3', c.right && 'text-right tabular-nums')}>{c.cell(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-2 md:hidden">
        {data.data.map((row) => (
          <li key={row.id} className="card p-4 text-sm">
            <div className="mb-2">{name(row)}</div>
            <dl className="space-y-1.5">
              {rest.map((c) => <div key={c.head} className="flex justify-between gap-4"><dt className="shrink-0 text-gray-500">{c.head}</dt><dd className="min-w-0 break-words text-right">{c.cell(row)}</dd></div>)}
            </dl>
          </li>
        ))}
      </ul>
      <nav className="mt-3 flex items-center justify-between gap-3 text-sm text-gray-600" aria-label="Phân trang">
        <span>{data.total.toLocaleString('vi-VN')} mục, trang {data.page}/{pages}</span>
        <span className="flex gap-2">
          <button type="button" className="btn-ghost !min-h-0 px-3 py-1.5 text-sm disabled:opacity-40" disabled={data.page <= 1} onClick={() => onPage(String(data.page - 1))}>Trước</button>
          <button type="button" className="btn-ghost !min-h-0 px-3 py-1.5 text-sm disabled:opacity-40" disabled={data.page >= pages} onClick={() => onPage(String(data.page + 1))}>Sau</button>
        </span>
      </nav>
    </>
  );
}

const PROBLEM: Record<Problem, string> = {
  audio: 'Thiếu audio', image: 'Thiếu hình', content: 'Thiếu nội dung', options: 'Thiếu lựa chọn', answer: 'Thiếu đáp án', missing: 'Không còn trong ngân hàng',
};
export const Problems = ({ list }: { list: Problem[] }) => (
  <span className="inline-flex flex-wrap gap-1">{list.map((p) => <span key={p} className="whitespace-nowrap"><Badge color="red">{PROBLEM[p]}</Badge></span>)}</span>
);

export function PersonCell({ user }: { user: { fullName: string; email: string } }) {
  return <>{user.fullName}<span className="block break-all text-xs font-normal text-gray-500">{user.email}</span></>;
}
