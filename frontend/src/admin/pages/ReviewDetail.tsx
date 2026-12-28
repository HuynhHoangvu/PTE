import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorText } from '../../api';
import { ScoreCard } from '../../components/practice/shared/ScoreResult';
import { Button } from '../../components/ui';
import { isWaiting } from '../../hooks/useScoring';
import { TRAIT_LABELS, type ContentEvidence } from '../../types';
import { getAudio, send, type ReviewDetail as Detail } from '../api';
import { Field, inputClass, Notice, PageHeader, useAction, useAdminQuery, when } from '../ui';
import { typeName } from './Questions';
import { AttemptStatusBadge } from './Reviews';

export default function ReviewDetail() {
  const { id } = useParams();
  const { data: a, error } = useAdminQuery<Detail>(`reviews/${id}`, undefined, { refetchInterval: (q: any) => (isWaiting(q.state.data) ? 3000 : false) });
  if (error) return <Notice>{errorText(error)}</Notice>;
  if (!a) return <p role="status" className="text-sm text-gray-600">Đang tải…</p>;
  const content = a.evidence?.content as ContentEvidence | undefined;
  const given = a.selectedAnswers;

  return (
    <>
      <PageHeader title={`${a.user.fullName}, câu ${a.question.code}`} back="/admin/reviews" note={<>{typeName(a.question.type)}. {when(a.createdAt)}. {a.user.email}</>}><AttemptStatusBadge a={a} /></PageHeader>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <section className="card space-y-3 p-5">
            <h2 className="notebook-heading">Bài làm</h2>
            {a.hasAudio && <Recording id={a.id} />}
            {a.transcription && <div><p className="text-xs font-semibold text-gray-600">Máy nghe được</p><p className="text-sm leading-relaxed">{a.transcription}</p></div>}
            {a.textAnswer && <p className="whitespace-pre-wrap text-sm leading-relaxed">{a.textAnswer}</p>}
            {given != null && <p className="break-words text-sm">{Array.isArray(given) ? given.join(', ') : typeof given === 'object' ? Object.entries(given).map(([k, v]) => `${k}: ${v}`).join(', ') : String(given)}</p>}
            {!a.hasAudio && !a.textAnswer && given == null && <p className="text-sm text-gray-600">Không có bài làm.</p>}
          </section>
          <section className="card space-y-3 p-5 text-sm">
            <div className="flex items-center justify-between"><h2 className="notebook-heading">Đề</h2><Link to={`/admin/questions/${a.question.id}`} className="font-semibold text-brand-primary hover:underline">Sửa câu hỏi</Link></div>
            {a.question.imageUrl && <img src={a.question.imageUrl} alt="Hình của câu hỏi" className="max-h-72 rounded-lg" />}
            {a.question.audioUrl && <audio controls preload="none" src={a.question.audioUrl} className="w-full" />}
            {a.question.title && <p className="font-semibold">{a.question.title}</p>}
            {a.question.content && !a.question.content.startsWith('[{') && <p className="max-h-72 overflow-y-auto whitespace-pre-wrap leading-relaxed">{a.question.content}</p>}
            {a.question.transcript && <p className="max-h-72 overflow-y-auto whitespace-pre-wrap leading-relaxed text-gray-700"><b>Lời thoại: </b>{a.question.transcript}</p>}
          </section>
        </div>

        <div className="space-y-5">
          {content?.needsReview && <Notice tone="warn">AI cho điểm nội dung nhưng không trích được câu nào có thật trong bài. Hãy kiểm tra lại.</Notice>}
          {a.status === 'SCORED' ? <ScoreCard result={a} /> : <Notice tone="warn">{isWaiting(a) ? 'Đang chấm, trang tự cập nhật.' : a.feedback || 'Bài này chưa có điểm.'}</Notice>}
          {(!!content?.quotes?.length || content?.reason) && (
            <section className="card space-y-2 p-4 text-sm">
              <h3 className="font-bold">Bằng chứng của AI cho điểm nội dung</h3>
              {content.quotes?.map((q) => <blockquote key={q} className="rounded bg-gray-50 px-3 py-2 italic">{q}</blockquote>)}
              {content.reason && <p className="text-gray-700">{content.reason}</p>}
            </section>
          )}
          {!isWaiting(a) && <EditForm key={`${a.totalScore}-${a.reviews.length}`} a={a} />}
          {a.reviews.length > 0 && (
            <section className="card p-5 text-sm">
              <h2 className="notebook-heading mb-3">Lịch sử điểm</h2>
              <ol className="space-y-3">
                {a.reviews.map((r) => (
                  <li key={r.id}>
                    <p><b>{r.reviewerName}</b> {r.after ? 'sửa điểm' : 'cho chấm lại'}, {when(r.createdAt)}</p>
                    <p className="text-gray-700">Trước đó: {r.before?.totalScore ?? '—'}{r.before?.maxScore ? `/${r.before.maxScore}` : ''} ({r.before?.scoredBy === 'human' ? 'người' : r.before?.scoredBy === 'offline' ? 'ước lượng thô' : r.before?.scoredBy === 'code' ? 'đáp án' : r.before?.scoredBy === 'ai' ? 'AI' : 'chưa có điểm'}){r.after && <>. Sau: {r.after.totalScore}/{r.after.maxScore}</>}</p>
                    <p className="text-gray-600">Lý do: {r.reason}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Recording({ id }: { id: string }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let made = '', gone = false;
    getAudio(id).then((b) => { if (!gone) setUrl(made = URL.createObjectURL(b)); }).catch(() => { if (!gone) setError('Không tải được bản ghi âm.'); });
    return () => { gone = true; URL.revokeObjectURL(made); };
  }, [id]);
  return error ? <p className="text-sm text-red-700">{error}</p> : <audio controls src={url || undefined} className="w-full" />;
}

function EditForm({ a }: { a: Detail }) {
  const traits = a.traits ?? (a.maxScore ? { content: a.maxScore } : {});
  const start = Object.fromEntries(Object.entries(traits).map(([k]) => [k, String(a.scoreBreakdown?.[k] ?? '')]));
  const [marks, setMarks] = useState<Record<string, string>>(start);
  const [reason, setReason] = useState('');
  const edit = useAction(() => send('patch', `reviews/${a.id}`, { traits: Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, Number(v)])), reason }));
  const rescore = useAction(() => send('post', `reviews/${a.id}/rescore`, { reason }));
  const names = Object.keys(traits);
  const filled = names.length > 0 && names.every((k) => marks[k] !== '');
  const changed = names.some((k) => marks[k] !== start[k]);
  const reasonOk = reason.trim().length >= 5;
  return (
    <section className="card space-y-4 p-5">
      <h2 className="notebook-heading">Sửa điểm</h2>
      <Notice>{edit.message ?? rescore.message}</Notice>
      {names.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {names.map((k) => (
            <Field key={k} label={`${a.traits ? TRAIT_LABELS[k] ?? k : 'Điểm'} (0 đến ${traits[k]})`}>
              <input type="number" min={0} max={traits[k]} step="any" value={marks[k]} onChange={(e) => setMarks({ ...marks, [k]: e.target.value })} className={inputClass} />
            </Field>
          ))}
        </div>
      ) : <p className="text-sm text-gray-600">Bài cũ này không lưu điểm tối đa nên không sửa được.</p>}
      <Field label="Lý do" hint="Bắt buộc, ít nhất 5 ký tự. Điểm cũ vẫn được giữ trong lịch sử."><textarea rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} /></Field>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" loading={edit.isPending} disabled={!filled || !changed || !reasonOk || edit.isPending} onClick={() => edit.mutate()}>Lưu điểm mới</Button>
        <Button size="sm" variant="ghost" loading={rescore.isPending} disabled={!reasonOk || rescore.isPending} onClick={() => rescore.mutate()}>Cho máy chấm lại</Button>
      </div>
      <p className="text-xs text-gray-600">Chấm lại ở đây không trừ lượt của học viên.</p>
    </section>
  );
}
