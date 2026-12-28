import React from "react";
import { clsx } from "clsx";
import { Mic, Square, RotateCcw, AlertCircle, FileText } from "lucide-react";
import { Waveform } from "../../ui";
import { SampleAnswer, ScoreResult } from "./ScoreResult";
import { RecordingWaveform } from "./RecordingWaveform";
import { useRecorder } from "../../../hooks/useRecorder";
import { useScoring } from "../../../hooks/useScoring";
import { WordComparison } from "./WordComparison";
import { AIConsentModal } from "../../ui/AIConsentModal";

function TranscriptPreview({
  transcription,
  wordErrors,
}: {
  transcription: string;
  wordErrors: Array<{ word: string }>;
}) {
  const stems = new Set(
    (wordErrors || [])
      .map((w) => String(w.word || "").toLowerCase().replace(/[^a-z0-9']/g, ""))
      .filter(Boolean),
  );
  const tokens = transcription.split(/(\s+)/);

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-50 flex items-center gap-2">
        <FileText size={16} className="text-brand-gold" />
        <p className="font-bold text-sm text-gray-900">Bản ghi âm</p>
        {stems.size > 0 && (
          <span className="text-[10px] text-red-500 font-medium">
            ({stems.size} từ cần sửa)
          </span>
        )}
      </div>
      <div className="px-4 py-4 bg-gray-50">
        <p className="text-sm text-gray-700 leading-relaxed">
          {tokens.map((token, i) => {
            const t = token.trim();
            if (!t) return <span key={i}>{token}</span>;
            const stem = t
              .replace(/^[^\w]+|[^\w]+$/g, "")
              .toLowerCase()
              .replace(/[^a-z0-9']/g, "");
            const hasErr = stem ? stems.has(stem) : false;
            return hasErr ? (
              <span
                key={i}
                className="inline-flex items-center bg-red-100 text-red-700 border-b-2 border-red-400 rounded px-0.5 mx-0.5 font-semibold"
              >
                {t}
              </span>
            ) : (
              <span key={i}>{token}</span>
            );
          })}
        </p>
      </div>
    </div>
  );
}

export interface MicSectionProps {
  questionId: string;
  prepSeconds?: number;
  maxSeconds?: number;
  autoStart?: boolean;
  label?: string;
  originalText?: string;
  wordComparisonStatus?: "required_but_missing" | "enabled" | "disabled";
  suggestedAnswer?: string;
  /** ASQ: đáp án đã nằm trong feedback — ẩn khối xanh trùng lặp */
  showSuggestedAfterScore?: boolean;
}

export function MicSection({
  questionId,
  prepSeconds = 0,
  maxSeconds = 40,
  autoStart = true,
  label,
  originalText,
  wordComparisonStatus = "disabled",
  suggestedAnswer,
  showSuggestedAfterScore = true,
}: MicSectionProps) {
  const scoring = useScoring(questionId);
  const scored = scoring.result?.status === "SCORED" ? scoring.result : null;

  const handleReRecord = () => {
    scoring.reset();
    reset();
  };

  const {
    state,
    countdown,
    elapsed,
    audioUrl,
    micError,
    startRecording,
    startAutoRecording,
    stopRecording,
    reset,
    showConsentModal,
    acceptConsent,
    declineConsent,
  } = useRecorder({
    prepSeconds,
    maxSeconds,
    onStop: (blob, duration) => scoring.submit({ audio: blob, duration }),
  });

  React.useEffect(() => {
    if (!autoStart) return;
    startAutoRecording(state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, startAutoRecording]);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="px-0 py-2 sm:py-3 max-md:pb-3">
      {state === "idle" && prepSeconds > 0 && (
        <p className="text-xs sm:text-sm text-gray-600 text-center mb-3 sm:mb-4 leading-snug px-1">
          Ghi âm sẽ bắt đầu sau{" "}
          <span className="text-brand-gold font-bold tabular-nums">
            {formatTime(prepSeconds)}
          </span>
        </p>
      )}
      {state === "countdown" && (
        <p className="text-xs sm:text-sm text-center text-gray-600 mb-3 sm:mb-4 leading-snug">
          Bắt đầu sau{" "}
          <span className="text-brand-gold font-bold tabular-nums">
            {formatTime(countdown)}
          </span>
        </p>
      )}

      <div className="bg-gray-50 rounded-lg border border-gray-200 py-3 sm:py-4 mb-3 sm:mb-4 flex flex-col items-center px-2">
        <Waveform active={state === "recording"} />
        {state === "recording" && (
          <div className="flex items-center gap-2 mt-1.5 sm:mt-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[11px] sm:text-xs text-gray-500 tabular-nums">
              {formatTime(elapsed)} / {formatTime(maxSeconds)}
            </span>
          </div>
        )}
        {(state === "idle" || state === "stopped") && (
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1 text-center px-2 leading-snug max-sm:line-clamp-2">
            {state === "stopped"
              ? "Bấm nút mic để ghi lại từ đầu"
              : (label || "Chạm nút mic bên dưới để ghi âm")}
          </p>
        )}
      </div>

      <div className="flex justify-center items-end gap-4 sm:gap-6 max-md:mb-2">
        {state === "idle" || state === "countdown" ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              onClick={startRecording}
              className={clsx(
                "w-14 h-14 rounded-full flex items-center justify-center text-white transition-all motion-safe:active:scale-95",
                state === "countdown"
                  ? "bg-brand-gold animate-pulse hover:bg-brand-gold-bright shadow-[0_4px_16px_rgba(228,168,8,0.5)]"
                  : "bg-brand-gold hover:bg-brand-gold-bright hover:scale-105 shadow-card",
              )}
            >
              <Mic size={24} className="text-white" />
            </button>
            <span className="text-[10px] font-bold text-amber-900">
              {state === "countdown" ? `Bấm ghi ngay (${countdown}s)` : "Bấm để ghi âm"}
            </span>
          </div>
        ) : state === "recording" ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              onClick={stopRecording}
              className="w-14 h-14 rounded-full bg-white border-2 border-red-500 flex items-center justify-center hover:bg-red-50 transition-colors"
            >
              <Square size={20} className="fill-red-500 text-red-500" />
            </button>
            <span className="text-[10px] font-bold text-red-500">Stop</span>
          </div>
        ) : state === "stopped" ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              onClick={handleReRecord}
              className="w-14 h-14 rounded-full bg-brand-primary hover:bg-brand-orange flex items-center justify-center text-white transition-all motion-safe:active:scale-95 hover:scale-105 shadow-card"
            >
              <RotateCcw size={22} className="text-white" />
            </button>
            <span className="text-[10px] font-bold text-amber-900">Ghi lại</span>
          </div>
        ) : null}
      </div>

      {micError && (
        <div className="mt-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start gap-2">
          <AlertCircle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 leading-snug">{micError}</p>
        </div>
      )}

      {/* Recording waveform — hiển thị ngay khi ghi xong */}
      {audioUrl && state === "stopped" && (
        <div className="mt-3">
          <RecordingWaveform audioUrl={audioUrl} durationSec={elapsed || 1} />
        </div>
      )}

      <div className="mt-4 space-y-3">
        <ScoreResult scoring={scoring} />
        {scored?.transcription && (
          wordComparisonStatus === "enabled" && originalText
            ? <WordComparison original={originalText} transcription={scored.transcription} />
            : <TranscriptPreview transcription={scored.transcription} wordErrors={scored.wordErrors ?? []} />
        )}
        {scored && showSuggestedAfterScore && suggestedAnswer && <SampleAnswer text={suggestedAnswer} />}
      </div>

      <AIConsentModal
        isOpen={showConsentModal}
        onAccept={acceptConsent}
        onDecline={declineConsent}
      />
    </div>
  );
}
