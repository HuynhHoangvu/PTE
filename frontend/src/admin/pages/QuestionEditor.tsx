import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { errorText } from '../../api';
import { Button, ConfirmModal } from '../../components/ui';
import type { Question, QuestionType } from '../../types';
import { send, type AdminQuestion } from '../api';
import {
  emptyDraft, hasLines, isBlanks, isChoice, isMultiple, isOrder, isWrongWords, nextLabel, parseGaps, toDraft, toDto, type QuestionDraft,
} from '../questionDraft';
import { Field, inputClass, Notice, PageHeader, Problems, useAction, useAdminQuery } from '../ui';
import { typeName, TYPE_OPTIONS } from './Questions';

const CONTENT_LABEL: Partial<Record<QuestionType, string>> = {
  SPEAKING_READ_ALOUD: 'Đoạn văn học viên đọc', SPEAKING_RESPOND_TO_SITUATION: 'Tình huống', WRITING_SUMMARIZE_WRITTEN_TEXT: 'Bài đọc cần tóm tắt',
  WRITING_ESSAY: 'Đề bài', READING_MCQ_MULTIPLE_ANSWER: 'Bài đọc', READING_MCQ_SINGLE_ANSWER: 'Bài đọc',
  LISTENING_HIGHLIGHT_INCORRECT_WORD: 'Bản chữ hiện trên màn hình (có từ sai)',
};
const token = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');

export default function QuestionEditor() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { data, error } = useAdminQuery<AdminQuestion>(`questions/${id}`, undefined, { enabled: !isNew });
  if (error) return <Notice>{errorText(error)}</Notice>;
  if (!isNew && !data) return <p role="status" className="text-sm text-gray-600">Đang tải…</p>;
  return <Form saved={data} />;
}

function Form({ saved }: { saved?: AdminQuestion }) {
  const navigate = useNavigate();
  const [d, setD] = useState<QuestionDraft>(() => (saved ? toDraft(saved) : emptyDraft('SPEAKING_READ_ALOUD')));
  const [dirty, setDirty] = useState(false);
  const [done, setDone] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const patch = (p: Partial<QuestionDraft>) => { setD((x) => ({ ...x, ...p })); setDirty(true); setDone(false); };
  const text = (k: 'code' | 'title' | 'content' | 'transcript' | 'suggestedAnswer' | 'tips' | 'audioUrl' | 'imageUrl' | 'gapText' | 'distractors' | 'lines') =>
    ({ value: d[k], onChange: (e: { target: { value: string } }) => patch({ [k]: e.target.value }), className: inputClass });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = useAction(
    () => send<AdminQuestion>(saved ? 'put' : 'post', saved ? `questions/${saved.id}` : 'questions', toDto(d)),
    (q) => { setDirty(false); setDone(true); setD(toDraft(q)); if (!saved) navigate(`/admin/questions/${q.id}`, { replace: true }); },
  );
  const archive = useAction((archived: boolean) => send<AdminQuestion>('patch', `questions/${saved!.id}/archive`, { archived }));

  const t = d.type;
  const heard = t.startsWith('LISTENING_') || ['SPEAKING_REPEAT_SENTENCE', 'SPEAKING_RETELL_LECTURE', 'SPEAKING_ANSWER_SHORT_QUESTION', 'SPEAKING_SUMMARISE_GROUP_DISCUSSION'].includes(t);
  const speakingOrWriting = /^(SPEAKING|WRITING)|SUMMARIZE_SPOKEN/.test(t);
  const gaps = isBlanks(t) ? parseGaps(d.gapText) : [];

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <PageHeader title={saved ? saved.code : 'Thêm câu hỏi'} back="/admin/questions" note={saved && (saved.problems.length ? <Problems list={saved.problems} /> : saved.isArchived ? 'Đã cất, học viên không thấy.' : 'Đủ dữ liệu.')}>
        {saved && <a href={`/question/${saved.id}`} target="_blank" rel="noreferrer" className="px-2 text-sm font-semibold text-brand-primary hover:underline">Xem như học viên</a>}
        {saved && (saved.isArchived
          ? <Button type="button" size="sm" variant="ghost" loading={archive.isPending} onClick={() => archive.mutate(false)}>Dùng lại</Button>
          : <Button type="button" size="sm" variant="ghost" onClick={() => setArchiving(true)}>Cất câu này</Button>)}
        <Button type="submit" size="sm" loading={save.isPending}>Lưu</Button>
      </PageHeader>
      <Notice>{save.message ?? archive.message}</Notice>
      {done && !save.message && <Notice tone="ok">Đã lưu.</Notice>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="card space-y-5 p-5">
          {!saved && (
            <Field label="Dạng câu">
              <select value={t} onChange={(e) => { setD({ ...emptyDraft(e.target.value as QuestionType), code: d.code }); setDirty(true); }} className={inputClass}>
                {TYPE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
          )}
          {saved && <p className="text-sm text-gray-600">{typeName(t)}</p>}

          {heard && (
            <Field label="Link audio" hint="Bắt đầu bằng https://"><input {...text('audioUrl')} type="text" inputMode="url" /></Field>
          )}
          {heard && d.audioUrl && <audio controls preload="none" src={d.audioUrl} className="w-full" />}
          {t === 'SPEAKING_DESCRIBE_IMAGE' && <>
            <Field label="Link hình" hint="Bắt đầu bằng https://"><input {...text('imageUrl')} type="text" inputMode="url" /></Field>
            {d.imageUrl && <img src={d.imageUrl} alt="Hình của câu hỏi" className="max-h-72 rounded-lg border border-gray-200" />}
          </>}

          {CONTENT_LABEL[t] && <Field label={CONTENT_LABEL[t]!}><textarea {...text('content')} rows={7} /></Field>}

          {isBlanks(t) && <>
            <Field label="Đoạn văn có chỗ trống" hint={t === 'READING_FIB_R_W'
              ? <>Viết <code>[[đáp án|sai 1|sai 2|sai 3]]</code> ở mỗi chỗ trống. Từ đầu tiên là đáp án.</>
              : <>Viết <code>[[đáp án]]</code> ở mỗi chỗ trống.</>}>
              <textarea {...text('gapText')} rows={9} />
            </Field>
            {t === 'READING_FIB_R' && <Field label="Từ gây nhiễu" hint="Mỗi dòng một từ. Đáp án được thêm vào kho từ tự động."><textarea {...text('distractors')} rows={4} /></Field>}
            {gaps.length > 0 && (
              <div>
                <p className="mb-1 text-sm font-semibold text-gray-700">Xem trước</p>
                <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm leading-7">
                  {gaps.map((p, i) => ('answer' in p
                    ? <span key={i} className={clsx('mx-0.5 rounded px-1.5 py-0.5', p.answer ? 'bg-brand-gold-light font-semibold' : 'bg-red-100 text-red-800')}>{p.answer || 'thiếu đáp án'}{p.others.length > 0 && <span className="font-normal text-gray-600"> / {p.others.join(' / ')}</span>}</span>
                    : <span key={i}>{p.text}</span>))}
                </p>
              </div>
            )}
          </>}

          {(isChoice(t) || isOrder(t)) && <Choices d={d} patch={patch} title={isChoice(t) && /MCQ/.test(t) ? <Field label="Câu hỏi"><input {...text('title')} /></Field> : null} />}

          {isWrongWords(t) && d.content && (
            <div>
              <p className="mb-1 text-sm font-semibold text-gray-700">Bấm vào các từ sai so với audio ({d.key.length} từ)</p>
              <p className="rounded-lg bg-gray-50 p-3 text-sm leading-8">
                {d.content.split(/\s+/).filter(token).map((w, i) => {
                  const on = d.key.some((k) => token(k) === token(w));
                  return <button key={i} type="button" aria-pressed={on} onClick={() => patch({ key: on ? d.key.filter((k) => token(k) !== token(w)) : [...d.key, w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')] })}
                    className={clsx('mr-1 rounded px-1', on ? 'bg-red-100 font-semibold text-red-800' : 'hover:bg-gray-200')}>{w}</button>;
                })}
              </p>
            </div>
          )}

          {hasLines(t) && <Field label={t === 'SPEAKING_ANSWER_SHORT_QUESTION' ? 'Đáp án chấp nhận' : 'Ý chính cần nêu'} hint="Mỗi dòng một mục."><textarea {...text('lines')} rows={4} /></Field>}
          {heard && <Field label="Lời thoại" hint={t === 'LISTENING_DICTATION' ? 'Đây là đáp án của câu này.' : 'Để trống thì máy tự nghe và ghi lại khi chấm lần đầu.'}><textarea {...text('transcript')} rows={5} /></Field>}
          {speakingOrWriting && <Field label="Bài mẫu"><textarea {...text('suggestedAnswer')} rows={5} /></Field>}
        </div>

        <div className="card h-fit space-y-4 p-5">
          <Field label="Mã câu"><input {...text('code')} required maxLength={30} /></Field>
          {!/MCQ/.test(t) && <Field label="Tiêu đề"><input {...text('title')} maxLength={500} /></Field>}
          <Field label="Độ khó">
            <select value={d.level} onChange={(e) => patch({ level: e.target.value as Question['level'] })} className={inputClass}><option value="Easy">Dễ</option><option value="Medium">Trung bình</option><option value="Hard">Khó</option></select>
          </Field>
          {t.startsWith('SPEAKING_') && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Chuẩn bị (giây)"><input type="number" min={0} max={600} value={d.prepTime} onChange={(e) => patch({ prepTime: Number(e.target.value) })} className={inputClass} /></Field>
              <Field label="Trả lời (giây)"><input type="number" min={1} max={3600} value={d.responseTime} onChange={(e) => patch({ responseTime: Number(e.target.value) })} className={inputClass} /></Field>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.isRepeated} onChange={(e) => patch({ isRepeated: e.target.checked })} /> Hay ra thi</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.isTrending} onChange={(e) => patch({ isTrending: e.target.checked })} /> Đang nổi bật</label>
          <Field label="Mẹo làm bài"><textarea {...text('tips')} rows={4} /></Field>
        </div>
      </div>

      <ConfirmModal isOpen={archiving} danger={false} title="Cất câu này?" message="Học viên không còn thấy câu này. Bài làm cũ vẫn giữ nguyên và bạn dùng lại được bất cứ lúc nào." confirmLabel="Cất"
        onConfirm={() => { setArchiving(false); archive.mutate(true); }} onCancel={() => setArchiving(false)} />
    </form>
  );
}

function Choices({ d, patch, title }: { d: QuestionDraft; patch: (p: Partial<QuestionDraft>) => void; title: React.ReactNode }) {
  const order = isOrder(d.type);
  const multiple = isMultiple(d.type);
  const swap = (i: number, j: number) => {
    const choices = [...d.choices];
    [choices[i], choices[j]] = [choices[j], choices[i]];
    patch({ choices, orderUnknown: false });
  };
  const icon = 'rounded p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-30';
  return (
    <>
      {title}
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-gray-700">{order ? 'Các đoạn, xếp theo thứ tự đúng' : multiple ? 'Lựa chọn, đánh dấu mọi đáp án đúng' : 'Lựa chọn, đánh dấu một đáp án đúng'}</legend>
        {d.orderUnknown && (
          <Notice tone="warn">Câu này chưa có thứ tự đúng. Xếp lại các đoạn, hoặc <button type="button" className="font-semibold underline" onClick={() => patch({ orderUnknown: false })}>xác nhận thứ tự dưới đây là đúng</button>.</Notice>
        )}
        <ul className="space-y-2">
          {d.choices.map((c, i) => {
            const on = d.key.includes(c.label);
            return (
              <li key={c.label} className="flex items-start gap-2">
                {order
                  ? <span className="w-6 pt-2 text-center text-sm font-semibold text-gray-500">{i + 1}</span>
                  : <label className="flex items-center gap-1.5 pt-2 text-sm font-semibold"><input type={multiple ? 'checkbox' : 'radio'} name="answer" checked={on} aria-label={`${c.label} là đáp án đúng`}
                    onChange={() => patch({ key: multiple ? (on ? d.key.filter((k) => k !== c.label) : [...d.key, c.label]) : [c.label] })} />{c.label}</label>}
                <textarea rows={order || c.text.length > 90 ? 3 : 1} value={c.text} aria-label={order ? `Đoạn ${i + 1}` : `Lựa chọn ${c.label}`} className={inputClass}
                  onChange={(e) => patch({ choices: d.choices.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                {order && <>
                  <button type="button" className={icon} disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Đưa đoạn ${i + 1} lên`}><ArrowUp size={15} /></button>
                  <button type="button" className={icon} disabled={i === d.choices.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Đưa đoạn ${i + 1} xuống`}><ArrowDown size={15} /></button>
                </>}
                <button type="button" className={icon} onClick={() => patch({ choices: d.choices.filter((_, j) => j !== i), key: d.key.filter((k) => k !== c.label) })} aria-label={`Xóa mục ${i + 1}`}><Trash2 size={15} /></button>
              </li>
            );
          })}
        </ul>
        <Button type="button" size="sm" variant="ghost" className="mt-3" onClick={() => patch({ choices: [...d.choices, { label: nextLabel(d.choices), text: '' }] })}><Plus size={14} /> {order ? 'Thêm đoạn' : 'Thêm lựa chọn'}</Button>
      </fieldset>
    </>
  );
}
