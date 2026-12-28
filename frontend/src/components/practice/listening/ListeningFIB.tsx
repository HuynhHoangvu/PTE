import React from "react";
import { Question } from "../../../types";
import { AudioPlayer, Button } from "../../ui";
import { useScoring } from "../../../hooks/useScoring";
import { ScoreResult } from "../shared/ScoreResult";
import { parseListeningFibSegments } from "../../../utils/listeningFibSegments";
import { PracticeContentFrame } from "../shared/PracticeContentFrame";
import { CheckCircle2 } from "lucide-react";

export function ListeningFIB({ question }: { question: Question }) {
  const segments = parseListeningFibSegments(question);

  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const scoring = useScoring(question.id);
  const submitted = scoring.sent || scoring.submitting;
  let blankSeq = 0;
  return (
    <PracticeContentFrame stepHint="Nghe audio → Gõ từ vào chỗ trống">
      <div className="rounded-lg border border-gray-100 bg-gray-50/60 p-2 sm:p-3">
        <AudioPlayer
          src={question.audioUrl}
          countdownSeconds={7}
          showSpeedControl
        />
      </div>
      <div className="text-[15px] sm:text-base leading-[2.2] sm:leading-[2.5] text-gray-800 max-h-[45vh] sm:max-h-none overflow-y-auto pr-1">
        {segments.map((seg, i) => {
          if (!seg.isBlank) return <span key={i}>{seg.text}</span>;
          const id = String(++blankSeq);
          return (
            <input
              key={i}
              value={answers[id] || ""}
              onChange={(e) =>
                setAnswers((p) => ({ ...p, [id]: e.target.value }))
              }
              disabled={submitted}
              className="inline-block mx-0.5 sm:mx-1 px-1.5 sm:px-2 py-0.5 border-b-2 border-gray-400 focus:border-brand-yellow outline-none bg-transparent text-xs sm:text-sm min-w-[4.5rem] sm:min-w-[100px] text-brand-black font-medium"
            />
          );
        })}
      </div>
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => scoring.submit({ selectedAnswers: answers })}
          disabled={submitted}
        >
          Chấm điểm
        </Button>
      </div>

      {scoring.sent && question.correctAnswer && (
        <div className="mt-4 bg-green-50 border border-green-100 rounded-lg px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-green-600 mb-2 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Đáp án đúng (Correct Answers)</span>
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {(Array.isArray(question.correctAnswer)
              ? question.correctAnswer
              : Object.values(question.correctAnswer as Record<string, string>)
            ).map((v: string, i: number) => (
              <div key={i} className="text-sm">
                <span className="text-gray-500 text-xs mr-1">Blank {i + 1}:</span>
                <span className="font-bold text-green-700">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ScoreResult scoring={scoring} />
    </PracticeContentFrame>
  );
}
