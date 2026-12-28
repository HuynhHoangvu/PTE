import { useDeferredValue, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronRight, Shuffle } from "lucide-react";
import { questionsApi } from "../../api";
import { MainLayout } from "../../components/layout/Sidebar";
import { useTranslation } from "../../stores/languageStore";
import { QUESTION_TYPE_LABELS, type Question, type QuestionSkill, type QuestionType } from "../../types";
import { getQuestionListPreview } from "../../utils/questionListPreview";
import { MobileBackHeader } from "../layout/MobileShell";

const PAGE_SIZE = 20;
type ListedQuestion = Question & { latestScore?: number | null; latestMaxScore?: number | null; position?: number };
type QuestionPage = { data: ListedQuestion[]; total: number };

function QuestionList({ mobile }: { mobile: boolean }) {
  const { skill, type } = useParams<{ skill: string; type: string }>();
  const navigate = useNavigate();
  const { language } = useTranslation();
  const vi = language === "vi";
  const qType = (type ?? "").toUpperCase() as QuestionType;
  const skillKey = (skill ?? "").toUpperCase() as QuestionSkill;
  const label = QUESTION_TYPE_LABELS[qType] ?? qType;
  const searchLabel = qType.startsWith("READING_") || qType.startsWith("WRITING_") || qType === "SPEAKING_READ_ALOUD"
    ? (vi ? "Tìm theo tên, nội dung hoặc mã" : "Search by title, text or code")
    : (vi ? "Tìm theo tên hoặc mã" : "Search by title or code");
  const back = "/practice/" + (skill ?? "");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<NonNullable<Question["level"]> | "">("");
  const [randomBusy, setRandomBusy] = useState(false);
  const [randomError, setRandomError] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, refetch } =
    useInfiniteQuery<QuestionPage>({
      queryKey: ["questions-list", skillKey, qType, deferredSearch, level],
      queryFn: ({ pageParam }) => questionsApi.list({
        type: qType, skill: skillKey, withPosition: true, search: deferredSearch || undefined, level: level || undefined, page: Number(pageParam), limit: PAGE_SIZE,
      }),
      initialPageParam: 1,
      getNextPageParam: (last, pages) => pages.length * PAGE_SIZE < last.total ? pages.length + 1 : undefined,
      enabled: Boolean(label),
    });

  const questions = data?.pages.flatMap((page) => page.data) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  async function openRandom() {
    setRandomBusy(true);
    setRandomError(false);
    try {
      const question = await questionsApi.random({ type: qType, skill: skillKey, level: level || undefined });
      if (question?.id) navigate("/question/" + question.id);
      else setRandomError(true);
    } catch {
      setRandomError(true);
    } finally {
      setRandomBusy(false);
    }
  }

  return (
    <>
      {mobile && <MobileBackHeader title={vi ? "Ngân hàng câu hỏi" : "Question bank"} onBack={() => navigate(back)} />}
      <div className={mobile ? "practice-mobile-body" : undefined}>
        <div className="notebook-page space-y-5">
          {!mobile && <Link to={back} className="text-sm font-medium text-brand-gold hover:underline">← {vi ? "Các dạng bài" : "Question types"}</Link>}
          <header>
            <h1 className="notebook-title">{label || (vi ? "Dạng bài không hợp lệ" : "Invalid question type")}</h1>
            {!isLoading && <p className="mt-2 text-sm text-gray-600">{total} {vi ? "câu hỏi" : "questions"}</p>}
          </header>
          <div className="card flex flex-wrap items-end gap-3 p-3 sm:p-4">
            <label className="min-w-36 grow space-y-1 text-xs font-semibold">
              <span>{searchLabel}</span>
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="block h-10 w-full rounded-xl border border-green-100 bg-white px-3 text-sm font-normal" />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>{vi ? "Độ khó" : "Difficulty"}</span>
              <select value={level} onChange={(event) => setLevel(event.target.value as typeof level)} className="block h-10 rounded-xl border border-green-100 bg-white px-3 text-sm">
                <option value="">{vi ? "Tất cả" : "Any"}</option>
                <option value="Easy">{vi ? "Dễ" : "Easy"}</option>
                <option value="Medium">{vi ? "Trung bình" : "Medium"}</option>
                <option value="Hard">{vi ? "Khó" : "Hard"}</option>
              </select>
            </label>
            <button type="button" disabled={randomBusy || total === 0 || Boolean(deferredSearch)} onClick={openRandom} className="btn-ghost min-h-10 disabled:opacity-50">
              <Shuffle size={15} /> {vi ? "Câu ngẫu nhiên" : "Random question"}
            </button>
          </div>

          {randomError && <p role="status" className="text-sm text-gray-600">{vi ? "Chưa tìm được câu ngẫu nhiên." : "No random question found."}</p>}
          {isLoading && <p role="status" className="text-sm text-gray-600">{vi ? "Đang tải câu hỏi…" : "Loading questions…"}</p>}
          {isError && <button className="btn-ghost" onClick={() => refetch()}>{vi ? "Thử tải lại" : "Retry"}</button>}
          {!isLoading && !isError && questions.length === 0 && <p className="card p-5 text-sm text-gray-600">{vi ? "Chưa có câu phù hợp." : "No matching questions."}</p>}
          {questions.length > 0 && <ul className="notebook-list">
            {questions.map((question, index) => {
              const score = question.latestScore;
              const position = question.position ?? (!deferredSearch && !level ? index + 1 : undefined);
              const title = getQuestionListPreview(question, 90) || label;
              const numberLabel = position == null ? "" : `${vi ? "Câu" : "Question"} ${position}`;
              const difficulty = vi
                ? { Easy: "Dễ", Medium: "Trung bình", Hard: "Khó" }[question.level]
                : question.level;
              return (
                <li key={question.id}>
                  <Link to={"/question/" + question.id} className="notebook-row">
                    <span className="min-w-0 grow">
                      <span className="block font-semibold">{numberLabel && <>{numberLabel} · </>}{title}</span>
                      <span className="mt-0.5 block text-xs text-gray-600" title={question.code}>{difficulty}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-brand-gold">{score != null ? (question.latestMaxScore ? `${score}/${question.latestMaxScore}` : "—") : (vi ? "Chưa luyện" : "Not attempted")}</span>
                    <ChevronRight size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>}
          {hasNextPage && <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="btn-ghost disabled:opacity-50">{vi ? "Tải thêm" : "Load more"}</button>}
        </div>
      </div>
    </>
  );
}
export default function MQuestionListPage() {
  return <div className="mobile-page-full"><QuestionList mobile /></div>;
}
export function DesktopQuestionListPage() {
  return <MainLayout><QuestionList mobile={false} /></MainLayout>;
}
