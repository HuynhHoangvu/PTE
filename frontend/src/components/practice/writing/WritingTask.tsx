import React from "react";
import { clsx } from "clsx";
import { Question } from "../../../types";
import { useScoring } from "../../../hooks/useScoring";
import { Button } from "../../ui";
import { PracticeContentFrame } from "../shared/PracticeContentFrame";
import { SampleAnswer, ScoreResult } from "../shared/ScoreResult";

/** `min` to `max` earns full form marks. Outside `floor` to `ceiling` the whole answer scores 0, so it is not sent. */
export const WORD_LIMITS = {
  WRITING_ESSAY: { min: 200, max: 300, floor: 120, ceiling: 380 },
  WRITING_SUMMARIZE_WRITTEN_TEXT: { min: 5, max: 75, floor: 5, ceiling: 75 },
  LISTENING_SUMMARIZE_SPOKEN_TEXT: { min: 50, max: 70, floor: 40, ceiling: 100 },
};
type Limits = (typeof WORD_LIMITS)[keyof typeof WORD_LIMITS];

export const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function WordCount({ count, limits: { min, max, floor, ceiling } }: { count: number; limits: Limits }) {
  const zero = count > 0 && (count < floor || count > ceiling);
  const inside = count >= min && count <= max;
  return (
    <p className={clsx("text-xs", inside ? "text-green-700" : zero ? "text-red-600" : "text-gray-600")}>
      <b className="tabular-nums">{count}</b> từ, cần {min} đến {max}
      {count > 0 && !inside && (zero ? ". Ngoài khung này sẽ bị 0 điểm" : ". Sẽ mất điểm hình thức")}
    </p>
  );
}

export function useCountdown(seconds: number, stopped: boolean) {
  const [left, setLeft] = React.useState(seconds);
  React.useEffect(() => {
    if (stopped) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [stopped]);
  return { left, text: clock(left) };
}

export function Tips({ text }: { text: string }) {
  return (
    <details className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
      <summary className="cursor-pointer font-bold">Gợi ý từ khóa và hướng dẫn</summary>
      <p className="pt-2 leading-relaxed">{text}</p>
    </details>
  );
}

export function WritingTask({ question }: { question: Question }) {
  const essay = question.type === "WRITING_ESSAY";
  const limits = essay ? WORD_LIMITS.WRITING_ESSAY : WORD_LIMITS.WRITING_SUMMARIZE_WRITTEN_TEXT;
  const [answer, setAnswer] = React.useState("");
  const scoring = useScoring(question.id);
  const locked = scoring.sent || scoring.submitting;
  const timer = useCountdown(essay ? 1200 : 600, locked);
  const words = countWords(answer);

  return (
    <PracticeContentFrame stepHint={essay ? "Đọc đề → Viết essay 200–300 từ" : "Đọc đoạn → Viết một câu tóm tắt (5–75 từ)"}>
      {question.content && (
        <div className="practice-passage-scroll"><p className="practice-prose">{question.content}</p></div>
      )}

      <div>
        <label htmlFor="answer" className="mb-1.5 block text-xs font-bold text-gray-700">Bài làm của bạn</label>
        <textarea
          id="answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={locked}
          rows={essay ? 10 : 5}
          className="w-full resize-y rounded-lg border border-gray-200 p-3 text-[15px] text-gray-800 focus:border-brand-gold focus:outline-none disabled:bg-gray-50"
        />
        <div className="sticky bottom-0 z-20 mt-1 flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-2.5">
          <WordCount count={words} limits={limits} />
          <div className="flex shrink-0 items-center gap-3">
            <span className={clsx("text-sm font-bold tabular-nums", timer.left < 60 ? "text-red-600" : "text-gray-700")}>{timer.text}</span>
            <Button size="sm" disabled={locked || words < limits.floor || words > limits.ceiling} onClick={() => scoring.submit({ textAnswer: answer })}>
              Nộp bài
            </Button>
          </div>
        </div>
      </div>

      {question.tips && !locked && <Tips text={question.tips} />}
      <ScoreResult scoring={scoring} />
      {scoring.sent && question.suggestedAnswer && <SampleAnswer text={question.suggestedAnswer} />}
    </PracticeContentFrame>
  );
}
