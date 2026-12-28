import React from "react";
import { clsx } from "clsx";
import { Question } from "../../../types";
import { useScoring } from "../../../hooks/useScoring";
import { AudioPlayer, Button } from "../../ui";
import { PracticeContentFrame } from "../shared/PracticeContentFrame";
import { SampleAnswer, ScoreResult } from "../shared/ScoreResult";
import { countWords, Tips, useCountdown, WordCount, WORD_LIMITS } from "../writing/WritingTask";

/** Summarize Spoken Text and Write from Dictation. */
export function AudioTextAnswer({ question }: { question: Question }) {
  const summary = question.type === "LISTENING_SUMMARIZE_SPOKEN_TEXT";
  const limits = WORD_LIMITS.LISTENING_SUMMARIZE_SPOKEN_TEXT;
  const [answer, setAnswer] = React.useState("");
  const scoring = useScoring(question.id);
  const locked = scoring.sent || scoring.submitting;
  const timer = useCountdown(600, locked || !summary);
  const words = countWords(answer);
  const blocked = summary ? words < limits.floor || words > limits.ceiling : !words;
  const transcript = question.transcript || question.correctAnswer?.transcript;

  return (
    <PracticeContentFrame stepHint={summary ? "Nghe audio → Tóm tắt 50–70 từ" : "Nghe audio → Chép lại nội dung nghe được"}>
      <div className="rounded-lg border border-gray-100 bg-gray-50/60 p-2 sm:p-3">
        <AudioPlayer src={question.audioUrl} countdownSeconds={7} showSpeedControl />
      </div>
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={locked}
        rows={summary ? 5 : 3}
        aria-label="Bài làm của bạn"
        placeholder={summary ? "Viết bài tóm tắt…" : "Nghe và gõ lại nội dung…"}
        className="w-full resize-y rounded-lg border border-gray-200 p-3 text-[15px] text-gray-800 placeholder-gray-400 focus:border-brand-gold focus:outline-none disabled:bg-gray-50 sm:p-4"
      />
      <div className="flex items-center justify-between gap-3">
        {summary ? <WordCount count={words} limits={limits} /> : <p className="text-xs text-gray-600">{words} từ</p>}
        <div className="flex shrink-0 items-center gap-3">
          {summary && <span className={clsx("text-sm font-bold tabular-nums", timer.left < 60 ? "text-red-600" : "text-gray-700")}>{timer.text}</span>}
          <Button size="sm" onClick={() => scoring.submit({ textAnswer: answer })} disabled={locked || blocked}>Chấm điểm</Button>
        </div>
      </div>

      {summary && question.tips && !locked && (
        <Tips text={question.tips} />
      )}

      <ScoreResult scoring={scoring} />
      {scoring.sent && transcript && <SampleAnswer title="Lời thoại" text={transcript} />}
      {scoring.sent && question.suggestedAnswer && <SampleAnswer text={question.suggestedAnswer} />}
    </PracticeContentFrame>
  );
}
