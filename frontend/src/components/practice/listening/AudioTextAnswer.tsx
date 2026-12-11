import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clsx } from "clsx";
import { Question } from "../../../types";
import { AudioPlayer, Button, ScorePanel } from "../../ui";
import { attemptsApi } from "../../../api";
import { PracticeContentFrame } from "../shared/PracticeContentFrame";
import { getPracticeDisplayMax } from "../../../constants/scoring";
import { FileText, Lightbulb, AlertCircle } from "lucide-react";

/** Parse feedback kiểu WFD "9/10 words correct" — dùng cho bài chấm cũ (scale 0–90). */
function parseDictationWordScore(feedback?: string): { correct?: number; totalWords?: number } {
  const m = feedback?.match(/(\d+)\s*\/\s*(\d+)\s*words/i);
  if (!m) return {};
  return { correct: Number(m[1]), totalWords: Number(m[2]) };
}

function DictationOrSstScorePanel({
  result,
  question,
  displayMaxScore,
}: {
  result: { totalScore?: number; scoreBreakdown?: Record<string, number>; feedback?: string };
  question: Question;
  displayMaxScore: number;
}) {
  const bd = result.scoreBreakdown as Record<string, number> | undefined;
  const rawTotal = result.totalScore ?? 0;
  const parsed = parseDictationWordScore(result.feedback);

  let displayTotal = rawTotal;
  let contentMax = bd?.content_max ?? displayMaxScore;
  let displayBreakdown = result.scoreBreakdown;

  if (question.type === "LISTENING_DICTATION") {
    contentMax = bd?.content_max ?? parsed.totalWords ?? displayMaxScore;
    if (bd?.content_max != null) {
      displayTotal = rawTotal;
    } else if (parsed.correct != null) {
      displayTotal = parsed.correct;
    } else if (rawTotal > contentMax) {
      displayTotal = Math.round((rawTotal / 90) * contentMax);
    }
    if (bd?.content_max == null) {
      displayBreakdown = { ...bd, content: displayTotal, content_max: contentMax };
    }
  }

  return (
    <ScorePanel
      totalScore={displayTotal}
      breakdown={displayBreakdown}
      feedback={result.feedback}
      maxScore={contentMax}
    />
  );
}

export function AudioTextAnswer({
  question,
  minWords,
  maxWords,
  maxScore = 90,
}: {
  question: Question;
  minWords?: number;
  maxWords?: number;
  maxScore?: number;
}) {
  const [answer, setAnswer] = React.useState("");
  const [timeLeft, setTimeLeft] = React.useState(600);
  const [submitted, setSubmitted] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  const qc = useQueryClient();
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  const isSst = minWords != null || maxWords != null;
  const displayMaxScore = React.useMemo(
    () => (isSst ? maxScore : getPracticeDisplayMax(question)),
    [isSst, maxScore, question],
  );
  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  React.useEffect(() => {
    if (submitted) return;
    const t = setInterval(() => setTimeLeft((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, [submitted]);

  const submitMutation = useMutation({
    mutationFn: () =>
      attemptsApi.submitText({ questionId: question.id, textAnswer: answer }),
    onSuccess: async (data) => {
      setSubmitted(true);
      if (data.status === "SCORED") {
        setResult(data);
      } else {
        let tries = 0;
        const poll = async () => {
          const r = await attemptsApi.pollScore(data.id);
          if (r.status === "SCORED" || r.status === "ERROR") { setResult(r); return; }
          if (++tries < 20) setTimeout(poll, 2000);
        };
        poll();
      }
      qc.invalidateQueries({ queryKey: ["attempts", question.id] });
    },
  });

  const stepHint =
    maxWords != null
      ? `Nghe audio → Viết ${minWords || 0}–${maxWords} từ`
      : "Nghe audio → Chép lại nội dung nghe được";

  return (
    <PracticeContentFrame stepHint={stepHint}>
      <div className="rounded-lg border border-gray-100 bg-gray-50/60 p-2 sm:p-3">
        <AudioPlayer
          src={question.audioUrl}
          countdownSeconds={7}
          showSpeedControl
        />
      </div>
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={submitted}
        rows={5}
        className="w-full border border-gray-200 rounded-lg p-3 sm:p-4 text-[15px] sm:text-sm text-gray-800 resize-none min-h-[8rem] sm:min-h-0 focus:outline-none focus:border-brand-yellow transition-colors placeholder-gray-300 disabled:bg-gray-50"
        placeholder={
          maxWords
            ? `Viết câu trả lời (${minWords || 0}–${maxWords} từ)...`
            : "Nghe và gõ lại nội dung..."
        }
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center">
        <span className="text-[11px] sm:text-xs text-gray-400 order-2 sm:order-1">
          {wordCount}
          {maxWords ? `/${maxWords} từ` : " từ"}
        </span>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 justify-end w-full sm:w-auto order-1 sm:order-2">
          {timeLeft < 6000 && (
            <span className="text-xs text-gray-500">
              Còn lại{" "}
              <span
                className={clsx(
                  "font-bold",
                  timeLeft < 60 ? "text-red-500" : "text-brand-orange",
                )}
              >
                {fmt(timeLeft)}
              </span>
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => submitMutation.mutate()}
            disabled={!answer.trim() || submitted || submitMutation.isPending}
          >
            {submitMutation.isPending ? "Đang chấm…" : "Chấm điểm"}
          </Button>
        </div>
      </div>

      {/* Tips / Gợi ý từ khóa cho SST */}
      {isSst && question.tips && (
        <details className="group mt-3 bg-amber-50/70 border border-amber-200/80 rounded-lg overflow-hidden transition-all">
          <summary className="px-4 py-2.5 flex items-center justify-between cursor-pointer list-none select-none hover:bg-amber-100/50">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
              <Lightbulb className="w-4 h-4 text-amber-600" />
              <span>Gợi ý từ khóa & Hướng dẫn</span>
            </div>
            <span className="text-[10px] text-amber-600 font-semibold group-open:rotate-180 transition-transform">▼</span>
          </summary>
          <div className="px-4 pb-3 pt-1 text-xs text-amber-900 leading-relaxed border-t border-amber-200/40">
            {question.tips}
          </div>
        </details>
      )}

      {submitted && (
        <div className="mt-4 space-y-3">
          {question.correctAnswer?.transcript && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-blue-500 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>Audio Transcript</span>
              </p>
              <p className="text-sm text-blue-900 italic leading-relaxed">
                {question.correctAnswer.transcript}
              </p>
            </div>
          )}
          {question.suggestedAnswer && (
            <div className="bg-green-50 border border-green-100 rounded-lg px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-green-600 mb-1.5 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Suggested Answer</span>
              </p>
              <div className="text-sm text-green-900 leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
                {question.suggestedAnswer}
              </div>
            </div>
          )}
        </div>
      )}

      {result?.status === "ERROR" && (
        <div className="mt-4 p-4 rounded-lg bg-red-50 border border-red-100 text-center">
          <div className="flex items-center justify-center gap-1.5 text-red-600 font-bold mb-1">
            <AlertCircle className="w-4 h-4" />
            <span>Chấm điểm thất bại</span>
          </div>
          <p className="text-sm text-red-500">
            Hệ thống AI không thể chấm điểm bài làm này. Vui lòng thử lại.
          </p>
        </div>
      )}

      {result?.status === "SCORED" && (
        <DictationOrSstScorePanel
          result={result}
          question={question}
          displayMaxScore={displayMaxScore}
        />
      )}
    </PracticeContentFrame>
  );
}
