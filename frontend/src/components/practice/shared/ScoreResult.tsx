import { AlertCircle, Bot, Check, Lightbulb, RotateCcw, X } from 'lucide-react';
import { clsx } from 'clsx';
import { errorCode, errorText } from '../../../api';
import type { Scoring } from '../../../hooks/useScoring';
import { TRAIT_LABELS, type Attempt, type ContentEvidence } from '../../../types';
import { Button } from '../../ui';

const barColor = (ratio: number) => (ratio >= 0.8 ? 'bg-green-500' : ratio >= 0.5 ? 'bg-amber-400' : 'bg-red-400');

const SOURCE: Partial<Record<NonNullable<Attempt['scoredBy']>, string>> = {
  offline: 'Ước lượng thô: AI đang gián đoạn nên chỉ so từ khóa. Lượt chấm đã được hoàn.',
  human: 'Giáo viên đã xem và sửa điểm bài này.',
};

/** Everything after "submit": waiting, failure with a retry, or the marks. */
export function ScoreResult({ scoring, compact }: { scoring: Scoring; compact?: boolean }) {
  const { result, waiting, error } = scoring;

  if (waiting) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 rounded-lg bg-brand-mint px-4 py-3 text-sm font-medium text-brand-primary">
        <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />
        {scoring.submitting ? 'Đang gửi bài…' : 'Đang chấm điểm, thường mất 10 đến 30 giây…'}
      </p>
    );
  }
  if (error) {
    const final = errorCode(error) === 'NO_ANSWER_KEY';
    return (
      <Problem text={errorText(error, 'Chưa gửi được bài.')}>
        {!final && <Button size="sm" onClick={scoring.sent ? scoring.rescore : scoring.resend}><RotateCcw size={14} /> Thử lại</Button>}
      </Problem>
    );
  }
  if (!result) return null;
  if (result.status !== 'SCORED') {
    return (
      <Problem text={result.feedback || 'Chưa chấm được bài này. Bài làm đã được lưu.'}>
        <Button size="sm" onClick={scoring.rescore}><RotateCcw size={14} /> Chấm lại</Button>
      </Problem>
    );
  }
  return <ScoreCard result={result} compact={compact} onRescore={result.scoredBy === 'offline' ? scoring.rescore : undefined} />;
}

function Problem({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3">
      <p className="flex items-start gap-2 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{text}</p>
      {children}
    </div>
  );
}

export function TraitBars({ breakdown }: { breakdown?: Record<string, any> | null }) {
  const traits = Object.keys(TRAIT_LABELS).filter((k) => typeof breakdown?.[k] === 'number' && breakdown[`${k}_max`] > 0);
  if (traits.length < 2) return null;
  return (
    <dl className="space-y-2.5">
      {traits.map((k) => {
        const value = breakdown![k];
        const max = breakdown![`${k}_max`];
        return (
          <div key={k} className="flex items-center gap-3 text-xs">
            <dt className="w-24 shrink-0 font-semibold text-gray-600">{TRAIT_LABELS[k]}</dt>
            <dd className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
              <div className={clsx('h-full rounded-full', barColor(value / max))} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
            </dd>
            <dd className="w-12 shrink-0 text-right font-semibold tabular-nums">{value}/{max}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function ScoreCard({ result, compact, onRescore }: { result: Attempt; compact?: boolean; onRescore?: () => void }) {
  const content = result.evidence?.content as ContentEvidence | undefined;
  const words = result.wordErrors ?? [];
  const vocab = result.vocabSuggestions ?? [];
  const speaking = !!result.transcription;
  return (
    <div className="space-y-3">
      <section className="card space-y-4 p-4 sm:p-5" aria-label="Điểm">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <p className="font-display text-3xl font-extrabold tabular-nums text-brand-primary">
            {result.totalScore ?? '—'}
            {result.maxScore != null && <span className="ml-1 text-sm font-normal text-gray-600">/{result.maxScore}</span>}
          </p>
          {result.feedback && <p className="min-w-48 flex-1 text-sm leading-relaxed text-gray-700">{result.feedback}</p>}
        </div>
        {!!SOURCE[result.scoredBy!] && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span>{SOURCE[result.scoredBy!]}</span>
            {onRescore && <Button size="sm" variant="outline" onClick={onRescore}>Chấm lại bằng AI</Button>}
          </div>
        )}
        <TraitBars breakdown={result.scoreBreakdown} />
      </section>

      {!compact && !!(content?.covered?.length || content?.missed?.length) && (
        <Section title="Nội dung">
          <ul className="space-y-1.5 text-sm">
            {content.covered?.map((x) => <li key={x} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-green-600" aria-label="Đã nêu" />{x}</li>)}
            {content.missed?.map((x) => <li key={x} className="flex gap-2 text-gray-600"><X size={15} className="mt-0.5 shrink-0 text-red-500" aria-label="Còn thiếu" />{x}</li>)}
          </ul>
        </Section>
      )}

      {words.length > 0 && (
        <Section title={speaking ? 'Từ cần luyện' : 'Lỗi chính tả'}>
          <ul className="space-y-2 text-sm">
            {words.map((w, i) => (
              <li key={i}><b className="text-red-600">{w.word}</b> <span className="text-gray-600">{w.issue}. {w.tip}</span></li>
            ))}
          </ul>
        </Section>
      )}

      {vocab.length > 0 && (
        <Section title="Gợi ý từ vựng">
          <ul className="space-y-2 text-sm">
            {vocab.map((v, i) => (
              <li key={i}><s className="text-gray-500">{v.original}</s> → <b className="text-brand-primary">{v.better}</b> <span className="text-gray-600">{v.reason}</span></li>
            ))}
          </ul>
        </Section>
      )}

      {result.tutorTip && (
        <p className="flex items-start gap-2.5 rounded-lg bg-brand-mint px-4 py-3 text-sm leading-relaxed text-brand-ink">
          <Bot size={18} className="mt-0.5 shrink-0 text-brand-primary" />{result.tutorTip}
        </p>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="card p-4"><h4 className="mb-2.5 text-sm font-bold text-brand-ink">{title}</h4>{children}</section>;
}

export function SampleAnswer({ text, title = 'Bài mẫu' }: { text: string; title?: string }) {
  return (
    <div className="rounded-lg border border-green-100 bg-green-50 px-4 py-3">
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-green-700"><Lightbulb size={13} /> {title}</p>
      <div className="max-h-60 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-green-900">{text}</div>
    </div>
  );
}
