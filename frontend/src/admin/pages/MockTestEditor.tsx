import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Wand2, X } from 'lucide-react';
import { errorText } from '../../api';
import { Button, ConfirmModal } from '../../components/ui';
import { QUESTION_TYPE_LABELS, SKILL_TYPES, type QuestionSkill } from '../../types';
import { get, send, type AdminQuestion, type AdminTest, type CountGap, type Page, type TestDraft, type TestItem } from '../api';
import { Field, inputClass, Notice, PageHeader, Pick, Problems, SearchBox, useAction, useAdminQuery } from '../ui';

const SECTIONS = ['speaking', 'writing', 'reading', 'listening'] as const;
type Section = (typeof SECTIONS)[number];
const sectionOf = (i: TestItem, s?: AdminTest['sections']): Section | undefined =>
  (i.type ? (i.type.split('_')[0].toLowerCase() as Section) : SECTIONS.find((k) => s?.[k].includes(i.id)));

const range = (g: CountGap) => (g.min === g.max ? `${g.min}` : `${g.min} đến ${g.max}`);

export default function MockTestEditor() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { data, error } = useAdminQuery<AdminTest>(`mock-tests/${id}`, undefined, { enabled: !isNew });
  if (error) return <Notice>{errorText(error)}</Notice>;
  if (!isNew && !data) return <p role="status" className="text-sm text-gray-600">Đang tải…</p>;
  return <Form saved={data} />;
}

function Form({ saved }: { saved?: AdminTest }) {
  const navigate = useNavigate();
  const [meta, setMeta] = useState({ code: saved?.code ?? '', title: saved?.title ?? '', description: saved?.description ?? '', durationMinutes: saved?.durationMinutes ?? 135, isActive: saved?.isActive ?? false });
  const [items, setItems] = useState<Record<Section, TestItem[]>>(() =>
    Object.fromEntries(SECTIONS.map((s) => [s, (saved?.items ?? []).filter((i) => sectionOf(i, saved?.sections) === s)])) as Record<Section, TestItem[]>);
  const [missing, setMissing] = useState<CountGap[]>([]);
  const [done, setDone] = useState(false);
  const [confirm, setConfirm] = useState<'draft' | 'archive' | null>(null);
  const change = (s: Section, list: TestItem[]) => { setItems((x) => ({ ...x, [s]: list })); setDone(false); };
  const total = SECTIONS.reduce((n, s) => n + items[s].length, 0);
  const broken = SECTIONS.flatMap((s) => items[s]).filter((i) => i.problems.length);

  const draft = useAction(() => get<TestDraft>('mock-tests/draft'), (d) => {
    setItems(Object.fromEntries(SECTIONS.map((s) => [s, d.items.filter((i) => sectionOf(i) === s)])) as Record<Section, TestItem[]>);
    setMeta((m) => ({ ...m, durationMinutes: d.durationMinutes }));
    setMissing(d.missing); setDone(false);
  });
  const save = useAction(
    () => send<AdminTest>(saved ? 'put' : 'post', saved ? `mock-tests/${saved.id}` : 'mock-tests', {
      ...meta, description: meta.description.trim() || null, sections: Object.fromEntries(SECTIONS.map((s) => [s, items[s].map((i) => i.id)])),
    }),
    (t) => { setDone(true); if (!saved) navigate(`/admin/mock-tests/${t.id}`, { replace: true }); },
  );
  const archive = useAction((archived: boolean) => send('patch', `mock-tests/${saved!.id}/archive`, { archived }));

  return (
    <>
      <PageHeader title={saved ? saved.title : 'Tạo đề'} back="/admin/mock-tests" note={`${total} câu${saved ? `, chấm đủ cần ${saved.creditsNeeded} lượt AI` : ''}`}>
        <Button size="sm" variant="outline" loading={draft.isPending} onClick={() => (total ? setConfirm('draft') : draft.mutate())}><Wand2 size={15} /> Tạo theo cấu trúc PTE</Button>
        {saved && <Button size="sm" variant="ghost" onClick={() => (saved.isArchived ? archive.mutate(false) : setConfirm('archive'))}>{saved.isArchived ? 'Dùng lại' : 'Cất đề'}</Button>}
        <Button size="sm" loading={save.isPending} onClick={() => save.mutate()}>Lưu</Button>
      </PageHeader>
      <Notice>{save.message ?? draft.message ?? archive.message}</Notice>
      {done && <Notice tone="ok">Đã lưu.</Notice>}
      {missing.length > 0 && <Notice tone="warn">Ngân hàng chưa đủ câu dùng được: {missing.map((m) => `${QUESTION_TYPE_LABELS[m.type]} có ${m.count}, cần ${m.min}`).join('; ')}.</Notice>}
      {broken.length > 0 && <Notice tone="warn">{broken.length} câu thiếu dữ liệu sẽ bị bỏ khi học viên thi: {broken.map((i) => i.code ?? 'câu đã xóa').join(', ')}.</Notice>}
      {!!saved?.structure.length && (
        <details className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <summary className="cursor-pointer font-semibold">Bản đã lưu lệch cấu trúc PTE ở {saved.structure.length} dạng</summary>
          <ul className="mt-2 list-disc pl-5">{saved.structure.map((g) => <li key={g.type}>{QUESTION_TYPE_LABELS[g.type]}: có {g.count}, đề thật có {range(g)}</li>)}</ul>
        </details>
      )}

      <div className="card mb-5 grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Tên đề"><input value={meta.title} maxLength={200} onChange={(e) => setMeta({ ...meta, title: e.target.value })} className={inputClass} /></Field>
        <Field label="Mã đề"><input value={meta.code} maxLength={30} onChange={(e) => setMeta({ ...meta, code: e.target.value })} className={inputClass} /></Field>
        <Field label="Mô tả"><input value={meta.description} maxLength={2000} onChange={(e) => setMeta({ ...meta, description: e.target.value })} className={inputClass} /></Field>
        <Field label="Thời gian (phút)"><input type="number" min={5} max={400} value={meta.durationMinutes} onChange={(e) => setMeta({ ...meta, durationMinutes: Number(e.target.value) })} className={inputClass} /></Field>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={meta.isActive} onChange={(e) => setMeta({ ...meta, isActive: e.target.checked })} /> Mở cho học viên</label>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((s) => <SectionCard key={s} name={s} items={items[s]} onChange={(list) => change(s, list)} />)}
      </div>

      <ConfirmModal isOpen={!!confirm} danger={false} title={confirm === 'draft' ? 'Thay toàn bộ câu trong đề?' : 'Cất đề này?'}
        message={confirm === 'draft' ? 'Các câu đang chọn được thay bằng bộ câu mới lấy ngẫu nhiên. Chưa lưu cho tới khi bạn bấm Lưu.' : 'Học viên không còn thấy đề. Kết quả đã thi vẫn giữ nguyên.'}
        confirmLabel={confirm === 'draft' ? 'Thay' : 'Cất'}
        onConfirm={() => { confirm === 'draft' ? draft.mutate() : archive.mutate(true); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </>
  );
}

function SectionCard({ name, items, onChange }: { name: Section; items: TestItem[]; onChange: (list: TestItem[]) => void }) {
  const [adding, setAdding] = useState(false);
  const swap = (i: number, j: number) => { const n = [...items]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  const icon = 'rounded p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-30';
  return (
    <section className="card p-5" aria-labelledby={`s-${name}`}>
      <div className="mb-2 flex items-center justify-between">
        <h2 id={`s-${name}`} className="font-display text-lg font-extrabold"><span className="capitalize">{name}</span> <span className="text-sm font-normal text-gray-600">{items.length} câu</span></h2>
        <Button size="sm" variant="ghost" onClick={() => setAdding(!adding)}>{adding ? 'Xong' : <><Plus size={14} /> Thêm câu</>}</Button>
      </div>
      {adding && <Picker skill={name.toUpperCase() as QuestionSkill} chosen={items} onAdd={(q) => onChange([...items, q])} />}
      <ol className="divide-y divide-gray-100 text-sm">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-2 py-2">
            <span className="w-6 shrink-0 text-right text-xs tabular-nums text-gray-500">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <Link to={`/admin/questions/${it.id}`} target="_blank" className="font-semibold text-brand-primary hover:underline">{it.code ?? 'Câu đã xóa'}</Link>{' '}
              <span className="text-gray-600">{it.type && QUESTION_TYPE_LABELS[it.type]}</span> <Problems list={it.problems} />
              {it.title && <span className="block truncate text-xs text-gray-500">{it.title}</span>}
            </span>
            <button type="button" className={icon} disabled={!i} onClick={() => swap(i, i - 1)} aria-label={`Đưa ${it.code} lên`}><ArrowUp size={14} /></button>
            <button type="button" className={icon} disabled={i === items.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Đưa ${it.code} xuống`}><ArrowDown size={14} /></button>
            <button type="button" className={icon} onClick={() => onChange(items.filter((x) => x.id !== it.id))} aria-label={`Bỏ ${it.code}`}><X size={14} /></button>
          </li>
        ))}
      </ol>
      {!items.length && !adding && <p className="text-sm text-gray-600">Chưa có câu nào.</p>}
    </section>
  );
}

function Picker({ skill, chosen, onAdd }: { skill: QuestionSkill; chosen: TestItem[]; onAdd: (q: TestItem) => void }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const { data, isFetching } = useAdminQuery<Page<AdminQuestion>>('questions', { skill, type: type || undefined, search: search || undefined, limit: 20 });
  const rows = (data?.data ?? []).filter((q) => !chosen.some((c) => c.id === q.id));
  return (
    <div className="mb-4 rounded-lg bg-gray-50 p-3">
      <div className="mb-2 flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} placeholder="Tìm trong toàn bộ ngân hàng" />
        <Pick label="Mọi dạng" value={type} onChange={setType} options={SKILL_TYPES[skill].map((t) => [t, QUESTION_TYPE_LABELS[t]])} />
      </div>
      <ul className="max-h-64 divide-y divide-gray-200 overflow-y-auto text-sm" aria-busy={isFetching}>
        {rows.map((q) => (
          <li key={q.id} className="flex items-center gap-2 py-1.5">
            <span className="min-w-0 flex-1 truncate"><b>{q.code}</b> {QUESTION_TYPE_LABELS[q.type]} <Problems list={q.problems} /> <span className="text-gray-500">{q.title}</span></span>
            <Button size="sm" variant="outline" disabled={q.problems.length > 0} onClick={() => onAdd(q)}>Thêm</Button>
          </li>
        ))}
      </ul>
      {data && <p className="mt-2 text-xs text-gray-600">{data.total > 20 ? `Hiện 20 trong ${data.total.toLocaleString('vi-VN')} câu. Gõ thêm để thu hẹp.` : `${data.total} câu`}</p>}
    </div>
  );
}
