import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { questionsApi, attemptsApi } from "../../api";
import { QUESTION_TYPE_LABELS } from "../../types";
import { MobileBackHeader } from "../layout/MobileShell";
import { MBadge, MErrorState, MSkeletonQuestion } from "../ui";
import { isWaiting } from "../../hooks/useScoring";
import { AttemptHistory } from "../../components/practice/AttemptHistory";
import { QuestionBody } from "../../components/practice/QuestionBody";
import { clsx } from "clsx";
import { Bookmark, Flame, Repeat, Lightbulb } from "lucide-react";

// ── Bookmark hook ──────────────────────────────────────────────────────────────
function useBookmark(questionId: string) {
  const key = "fly_edu_bookmarks";
  const getAll = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  };
  const [bookmarked, setBookmarked] = React.useState(() => getAll().includes(questionId));

  React.useEffect(() => {
    setBookmarked(getAll().includes(questionId));
  }, [questionId]);

  const toggle = () => {
    const all = getAll();
    const next = all.includes(questionId)
      ? all.filter((id) => id !== questionId)
      : [...all, questionId];
    localStorage.setItem(key, JSON.stringify(next));
    setBookmarked(!bookmarked);
  };

  return { bookmarked, toggle };
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function MQuestionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookmarked, toggle: toggleBookmark } = useBookmark(id || "");
  const { data: question, isLoading, isError } = useQuery({
    queryKey: ["question", id],
    queryFn: () => questionsApi.getOne(id!),
    enabled: !!id,
  });

  const { data: attemptsData } = useQuery({
    queryKey: ["attempts", id],
    queryFn: () => attemptsApi.getByQuestion(id!),
    enabled: !!id,
    refetchInterval: (q) => (q.state.data?.some(isWaiting) ? 3000 : false),
  });

  const { data: prevQ } = useQuery({
    queryKey: ["adjacent", question?.code, "prev"],
    queryFn: () => questionsApi.getAdjacent(question!.code, "prev", question!.type),
    enabled: !!question,
  });

  const { data: nextQ } = useQuery({
    queryKey: ["adjacent", question?.code, "next"],
    queryFn: () => questionsApi.getAdjacent(question!.code, "next", question!.type),
    enabled: !!question,
  });

  if (isLoading) {
    return (
      <div className="mobile-page-full">
        <div className="practice-mobile-header !bg-white !border-b !border-gray-100 !shadow-none">
          <div className="flex items-center h-[56px] px-4 gap-3">
            <div className="w-9 h-9 rounded-lg bg-gray-100" />
            <div className="h-4 w-1/3 m-skeleton rounded-lg" />
          </div>
        </div>
        <MSkeletonQuestion />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mobile-page-full flex flex-col">
        <div className="practice-mobile-header !bg-white !border-b !border-gray-100 !shadow-none">
          <div className="flex items-center h-[56px] px-4 gap-3">
            <button
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
        <div className="practice-mobile-body flex items-center justify-center">
          <MErrorState
            title="Không tải được câu hỏi"
            description="Kiểm tra kết nối mạng và thử lại."
          />
        </div>
      </div>
    );
  }

  if (!question || !id) {
    return (
      <div className="mobile-page-full flex items-center justify-center">
        <MErrorState title="Không tìm thấy câu hỏi" description="Câu hỏi này có thể đã bị xoá hoặc không tồn tại." />
      </div>
    );
  }

  const skillPath = question.skill.toLowerCase();
  const attempts = attemptsData || [];

  return (
    <div className="mobile-page-full bg-brand-cream">
      {/* Practice header */}
      <MobileBackHeader
        title={QUESTION_TYPE_LABELS[question.type as keyof typeof QUESTION_TYPE_LABELS]}
        onBack={() => navigate(`/practice/${skillPath}`)}
        right={
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleBookmark}
              className={clsx(
                "w-9 h-9 rounded-lg flex items-center justify-center border transition-colors",
                bookmarked
                  ? "bg-brand-gold border-brand-gold text-white"
                  : "bg-gray-100 border-gray-200 text-gray-400"
              )}
              title={bookmarked ? "Bỏ bookmark" : "Thêm bookmark"}
            >
              <Bookmark size={18} className={bookmarked ? "fill-white" : ""} />
            </button>
          </div>
        }
      />

      {/* Content */}
      <div className="practice-mobile-body pb-[120px]">
        {/* Body: meta dính trên + nội dung bài */}
        <div className="bg-white rounded-t-3xl min-h-[60vh] shadow-sm border border-gray-100/90 border-b-0 overflow-hidden">
          <div className="sticky top-0 z-10 bg-white/95 border-b border-gray-100 px-4 py-2.5 flex items-center gap-2 flex-wrap">
            <MBadge color="gray">{question.code}</MBadge>
            <MBadge
              color={
                question.level === "Easy" ? "green" : question.level === "Hard" ? "red" : "gold"
              }
            >
              {question.level}
            </MBadge>
            {question.isTrending && (
              <MBadge color="orange">
                <span className="inline-flex items-center gap-1">
                  <Flame size={11} /> Trending
                </span>
              </MBadge>
            )}
            {question.isRepeated && (
              <MBadge color="blue">
                <span className="inline-flex items-center gap-1">
                  <Repeat size={11} /> Hay ra
                </span>
              </MBadge>
            )}
          </div>
          <QuestionBody key={question.id} question={question} />
        </div>

        {/* Attempt history */}
        <div className="mt-4 px-4"><AttemptHistory attempts={attempts} /></div>

        {/* Tips */}
        {question.tips && (
          <div className="px-4 mt-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 mb-1.5">
                <Lightbulb size={13} className="text-amber-600" /> Tips & Tricks
              </p>
              <p className="text-sm text-amber-900 leading-relaxed">{question.tips}</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom navigation */}
      <div className="practice-mobile-bottom">
        <div className="flex items-center gap-2 px-4 h-[60px]">
          {/* Previous */}
          <button
            disabled={!prevQ}
            onClick={() => prevQ && navigate(`/question/${prevQ.id}`)}
            className={clsx(
              "flex-1 h-10 rounded-lg flex items-center justify-center gap-1 font-bold text-sm border transition-all",
              prevQ
                ? "border-gray-200 text-gray-700 active:bg-gray-50"
                : "border-gray-100 text-gray-300 cursor-not-allowed"
            )}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" />
            </svg>
            Trước
          </button>

          {/* Question list — navigate to list of same type */}
          <button
            onClick={() => navigate(`/practice/${skillPath}/${question.type.toLowerCase()}`)}
            className="h-10 px-3 rounded-lg bg-gray-100 flex items-center justify-center gap-1.5 text-gray-600 text-xs font-bold flex-shrink-0 active:bg-gray-200 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
            </svg>
            Chọn đề
          </button>

          {/* Next */}
          <button
            disabled={!nextQ}
            onClick={() => nextQ && navigate(`/question/${nextQ.id}`)}
            className={clsx(
              "flex-1 h-10 rounded-lg flex items-center justify-center gap-1 font-bold text-sm transition-all",
              nextQ
                ? "bg-brand-gold text-white motion-safe:active:scale-[0.97]"
                : "bg-gray-100 text-gray-300 cursor-not-allowed"
            )}
          >
            Tiếp
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
