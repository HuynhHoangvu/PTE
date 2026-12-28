import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { clsx } from "clsx";
import { mockTestApi } from "../../api";
import type { MockTest } from "../../types";
import { useCredits } from "../../hooks/useCredits";
import { CreditsChip } from "../../components/common/Credits";
import { MobileHeader } from "../layout/MobileShell";
import { MBadge, MSkeleton, MEmptyState } from "../ui";
import { 
  ClipboardCheck, 
  Clock, 
  Mic, 
  BatteryCharging, 
  VolumeX, 
  Check, 
  AlertTriangle, 
  ArrowRight, 
  ClipboardList, 
  CheckCircle2 
} from "lucide-react";

// ── Pre-test Checklist Modal ──────────────────────────────────────────────────
function PreTestModal({
  test, onStart, onClose,
}: {
  test: MockTest;
  onStart: () => void;
  onClose: () => void;
}) {
  const [checks, setChecks] = React.useState({ mic: false, charger: false, quiet: false });
  const credits = useCredits();
  const allChecked = Object.values(checks).every(Boolean);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 " onClick={onClose} />
      <div className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-50 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[20px] bg-white">
        {/* Header */}
        <div
          className="px-6 pt-6 pb-5 text-center bg-brand-mint"
        >
          <div className="w-14 h-14 mx-auto mb-3 rounded-lg bg-white text-brand-primary flex items-center justify-center">
            <ClipboardCheck size={28} />
          </div>
          <h2 className="font-display font-semibold text-xl text-brand-ink">Chuẩn bị thi</h2>
          <p className="text-sm text-brand-ink/80 mt-1">{test.title}</p>
          <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2">
            <Clock size={16} className="text-brand-primary" />
            <span className="font-bold text-brand-ink">{test.durationMinutes} phút</span>
          </div>
        </div>

        {/* Checklist */}
        <div className="px-6 py-5 space-y-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
            Kiểm tra trước khi thi
          </p>

          {[
            { key: "mic" as const, Icon: Mic, label: "Microphone hoạt động tốt", sub: "Speaking cần mic ghi âm" },
            { key: "charger" as const, Icon: BatteryCharging, label: "Đã cắm sạc điện thoại", sub: `Bài thi kéo dài ${test.durationMinutes} phút` },
            { key: "quiet" as const, Icon: VolumeX, label: "Môi trường yên tĩnh", sub: "Không có tiếng ồn xung quanh" },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setChecks((c) => ({ ...c, [item.key]: !c[item.key] }))}
              className={clsx(
                "w-full flex items-center gap-3 p-4 rounded-lg border-2 transition-all active:scale-[0.98] text-left",
                checks[item.key]
                  ? "border-green-400 bg-green-50"
                  : "border-gray-200 bg-gray-50"
              )}
            >
              <div className={clsx(
                "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 border-2 transition-all",
                checks[item.key] ? "bg-green-100 border-green-400 text-green-700" : "bg-white border-gray-200 text-gray-500"
              )}>
                {checks[item.key] ? <Check size={18} strokeWidth={3} /> : <item.Icon size={18} />}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm text-gray-900">{item.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{item.sub}</p>
              </div>
            </button>
          ))}
        </div>

        {credits && !credits.unlimited && (
          <p className="mx-6 mb-3 rounded-lg bg-brand-mint px-4 py-3 text-xs text-brand-ink">
            Chấm đủ bài cần <b>{test.creditsNeeded} lượt AI</b>, bạn còn <b>{credits.credits}</b>.
            {credits.credits < (test.creditsNeeded ?? 0) && " Bạn vẫn thi được. Câu chưa đủ lượt được lưu lại để chấm sau."}
          </p>
        )}

        {/* Warning */}
        <div className="mx-6 mb-4 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 font-medium leading-relaxed">
            Trong khi thi: <strong>không có nút Back</strong>, không thoát app. Timer sẽ chạy liên tục.
          </p>
        </div>

        {/* Buttons */}
        <div className="px-6 pb-8 space-y-2.5">
          <button
            onClick={onStart}
            disabled={!allChecked}
            className={clsx(
              "w-full py-4 rounded-lg font-bold text-base transition-all active:scale-[0.97] flex items-center justify-center gap-2",
              allChecked
                ? "bg-brand-gold text-white "
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            )}
          >
            <span>{allChecked ? "Bắt đầu thi ngay" : "Tick đủ 3 mục để bắt đầu"}</span>
            {allChecked && <ArrowRight size={18} />}
          </button>
          <button onClick={onClose} className="w-full text-sm text-gray-400 active:opacity-70">
            Hủy, để sau
          </button>
        </div>
      </div>
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MMockTestPage() {
  const navigate = useNavigate();
  const [tab, setTab] = React.useState<"library" | "history">("library");
  const [preTest, setPreTest] = React.useState<MockTest | null>(null);

  const { data: tests, isLoading } = useQuery({
    queryKey: ["mockTests"],
    queryFn: mockTestApi.list,
  });

  const { data: history } = useQuery({
    queryKey: ["mockHistory"],
    queryFn: mockTestApi.getHistory,
  });

  const getStatus = (id: string) => {
    if (!history) return "todo";
    const h = (history as any[]).find((h: any) => h.mockTestId === id);
    if (!h) return "todo";
    return h.status === "COMPLETED" ? "done" : "progress";
  };

  const getScore = (id: string) => {
    if (!history) return null;
    const h = (history as any[]).find((h: any) => h.mockTestId === id && h.status === "COMPLETED");
    return h?.totalScore ?? null;
  };

  const handleTestClick = (mt: any) => {
    const status = getStatus(mt.id);
    if (status === "progress") {
      navigate(`/mock-test/${mt.id}`);
    } else {
      setPreTest(mt);
    }
  };

  return (
    <>
      <MobileHeader title="Thi thử" right={<CreditsChip />} />

      <div className="px-4 space-y-3 pb-6">
        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          {(["library", "history"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                "flex-1 border-b-2 py-2.5 text-sm font-semibold transition-colors",
                tab === t ? "border-brand-gold text-brand-gold" : "border-transparent text-gray-600"
              )}
            >
              {t === "library" ? "Thư viện đề" : "Lịch sử"}
            </button>
          ))}
        </div>

        {/* Library */}
        {tab === "library" && (
          <div className="space-y-2.5">
            {isLoading && Array.from({ length: 3 }).map((_, i) => (
              <MSkeleton key={i} className="h-24 rounded-lg" />
            ))}

            {!isLoading && (tests || []).length === 0 && (
              <MEmptyState icon={<ClipboardList size={36} className="text-gray-300" />} title="Chưa có mock test" description="Hệ thống đang đồng bộ đề thi." />
            )}

            {(tests || []).map((mt: any) => {
              const status = getStatus(mt.id);
              const score = getScore(mt.id);

              return (
                <button
                  key={mt.id}
                  onClick={() => handleTestClick(mt)}
                  className="notebook-row card"
                >
                  <div className="w-12 h-12 rounded-lg bg-amber-50 flex flex-col items-center justify-center flex-shrink-0 border border-amber-100">
                    <span className="text-[8px] font-semibold text-amber-500 uppercase">PTE</span>
                    <span className="font-display font-semibold text-lg text-amber-700 leading-none">
                      {mt.code?.replace(/\D/g, "").slice(-2) || "??"}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-gray-900 truncate">{mt.title}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                      <Clock size={11} /> {mt.durationMinutes} phút · {mt.questionCount} câu
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <MBadge color={status === "done" ? "green" : status === "progress" ? "gold" : "gray"}>
                        {status === "done" ? "Hoàn thành" : status === "progress" ? "Tiếp tục" : "Chưa làm"}
                      </MBadge>
                      {score !== null && <MBadge color="gold">{Math.round(score)}/90</MBadge>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={clsx(
                      "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm",
                      status === "progress" ? "bg-amber-400" : "bg-brand-gold"
                    )}>
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path d={status === "progress" ? "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" : "M9 18l6-6-6-6"} strokeLinecap="round" />
                      </svg>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* History */}
        {tab === "history" && (
          <div className="space-y-2.5">
            {(!history || (history as any[]).length === 0) && (
              <MEmptyState icon={<ClipboardCheck size={36} className="text-gray-300" />} title="Chưa có lịch sử thi" description="Hoàn thành một mock test để xem kết quả." />
            )}
            {(history || []).map((h: any) => {
              const mt = (tests as any[])?.find((t: any) => t.id === h.mockTestId);
              return (
                <button
                  key={h.id}
                  onClick={() =>
                    h.status === "COMPLETED"
                      ? navigate(`/mock-test/result/${h.id}`)
                      : navigate(`/mock-test/${h.mockTestId}`)
                  }
                  className="notebook-row card"
                >
                  <div className={clsx(
                    "w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0",
                    h.status === "COMPLETED" ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"
                  )}>
                    {h.status === "COMPLETED" ? <CheckCircle2 size={24} /> : <Clock size={24} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-gray-900 truncate">{mt?.title || "Mock Test"}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(h.createdAt).toLocaleDateString("vi-VN", {
                        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    {h.totalScore != null && (
                      <p className="font-display font-semibold text-lg text-brand-gold">{Math.round(h.totalScore)}<span className="text-xs text-gray-400">/90</span></p>
                    )}
                    <MBadge color={h.status === "COMPLETED" ? "green" : "gold"}>
                      {h.status !== "COMPLETED" ? "Đang làm" : h.totalScore != null ? "Xong" : "Chưa chấm xong"}
                    </MBadge>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pre-test modal */}
      {preTest && (
        <PreTestModal
          test={preTest}
          onStart={() => { navigate(`/mock-test/${preTest.id}`); setPreTest(null); }}
          onClose={() => setPreTest(null)}
        />
      )}
    </>
  );
}
