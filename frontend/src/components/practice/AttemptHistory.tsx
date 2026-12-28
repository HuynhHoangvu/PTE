import { Attempt } from "../../types";
import { ScoreCard } from "./shared/ScoreResult";

const STATUS: Record<Attempt["status"], string> = {
  PENDING: "Đang chấm", SCORING: "Đang chấm", SCORED: "Đã chấm", ERROR: "Chấm lỗi", UNSCORED: "Chưa chấm",
};

/** The last ten answers to one question. Each row opens to show its marks. */
export function AttemptHistory({ attempts }: { attempts: Attempt[] }) {
  return (
    <section className="card overflow-hidden" aria-labelledby="attempt-history">
      <h3 id="attempt-history" className="border-b border-gray-100 px-4 py-3 text-sm font-bold">Lịch sử luyện tập</h3>
      {attempts.length === 0 && <p className="py-8 text-center text-sm text-gray-500">Chưa có lần nộp bài nào</p>}
      {attempts.map((a) => (
        <details key={a.id} className="border-b border-gray-100 last:border-0">
          <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50">
            <span className="text-gray-600">{new Date(a.createdAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span>
            <span className="flex-1 text-xs text-gray-500">{STATUS[a.status]}</span>
            <b className="tabular-nums text-brand-primary">
              {a.status === "SCORED" && a.totalScore != null && a.maxScore != null ? `${a.totalScore}/${a.maxScore}` : "—"}
            </b>
          </summary>
          <div className="space-y-3 bg-gray-50 p-3">
            {a.textAnswer && <p className="whitespace-pre-wrap rounded-lg bg-white p-3 text-sm text-gray-700">{a.textAnswer}</p>}
            {a.transcription && <p className="rounded-lg bg-white p-3 text-sm italic text-gray-700">{a.transcription}</p>}
            {a.status === "SCORED" ? <ScoreCard result={a} /> : <p className="text-sm text-gray-600">{a.feedback || STATUS[a.status]}</p>}
          </div>
        </details>
      ))}
    </section>
  );
}
