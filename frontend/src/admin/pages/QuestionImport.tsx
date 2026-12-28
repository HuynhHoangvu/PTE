import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui';
import { send, type ImportReport } from '../api';
import { Notice, PageHeader, useAction } from '../ui';

export default function QuestionImport() {
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [fileError, setFileError] = useState('');
  const [result, setResult] = useState<ImportReport | null>(null);
  const run = useAction((v: { rows: Record<string, any>[]; dryRun: boolean }) => send<ImportReport>('post', 'questions/import', v), setResult);

  const read = async (file?: File) => {
    setRows(null); setResult(null); setFileError(''); run.reset();
    if (!file) return;
    let data: unknown;
    try { data = JSON.parse(await file.text()); } catch { return setFileError('Tệp không phải JSON hợp lệ.'); }
    if (!Array.isArray(data) || !data.length || data.some((r) => typeof r !== 'object' || r === null)) return setFileError('Tệp phải là một danh sách câu hỏi, giống tệp xuất ra.');
    if (data.length > 1000) return setFileError('Mỗi lần nhập tối đa 1.000 câu. Hãy chia nhỏ tệp.');
    setRows(data);
    run.mutate({ rows: data, dryRun: true });
  };

  const count = (a: string) => result?.report.filter((r) => r.action === a).length ?? 0;
  const bad = result?.report.filter((r) => r.action === 'error') ?? [];

  return (
    <>
      <PageHeader title="Nhập câu hỏi" back="/admin/questions" note="Dùng tệp JSON có cùng dạng với tệp xuất ra. Câu trùng mã sẽ được cập nhật. Chưa có gì được lưu cho tới khi bạn bấm Lưu." />
      <Notice>{fileError || run.message}</Notice>
      <input type="file" accept=".json,application/json" aria-label="Tệp câu hỏi" onChange={(e) => read(e.target.files?.[0])} className="card mb-4 block w-full p-4 text-sm" />
      {run.isPending && <p role="status" className="text-sm text-gray-600">Đang kiểm tra…</p>}
      {result?.saved && <Notice tone="ok">Đã lưu {result.report.length} câu. <Link className="font-semibold underline" to="/admin/questions">Xem danh sách</Link></Notice>}
      {result && !result.saved && (
        <section className="card p-5">
          <p className="mb-4 text-sm"><b>{count('create')}</b> câu mới, <b>{count('update')}</b> câu cập nhật, <b className={bad.length ? 'text-red-700' : ''}>{bad.length}</b> câu lỗi.</p>
          {bad.length > 0 && (
            <ul className="mb-4 max-h-96 divide-y divide-gray-100 overflow-y-auto text-sm">
              {bad.map((r) => <li key={r.row} className="py-2"><b>Dòng {r.row}{r.code && `, ${r.code}`}</b><span className="block text-red-700">{r.errors.join('. ')}</span></li>)}
            </ul>
          )}
          {bad.length ? <p className="text-sm text-gray-600">Sửa các dòng lỗi rồi chọn lại tệp.</p> : <Button size="sm" loading={run.isPending} onClick={() => run.mutate({ rows: rows!, dryRun: false })}>Lưu {result.report.length} câu</Button>}
        </section>
      )}
    </>
  );
}
