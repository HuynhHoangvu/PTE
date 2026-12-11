import React from "react";
import { Capacitor } from "@capacitor/core";
import { BrandLogo } from "../../components/common/BrandLogo";
import { FileText, Target, Calendar, ArrowRight } from "lucide-react";

const KEY_ONBOARDING = "fly_onboarding_v2";
const KEY_TERMS_ACCEPTED = "fly_terms_accepted_v1";
export const KEY_TARGET_SCORE = "fly_target_score";
export const KEY_EXAM_DATE = "fly_exam_date";

export function useUserGoals() {
  return {
    targetScore: localStorage.getItem(KEY_TARGET_SCORE) || "",
    examDate: localStorage.getItem(KEY_EXAM_DATE) || "",
  };
}

type Phase = "welcome" | "personalize" | "consent" | "done";

const TARGET_SCORES = [
  { value: "30", label: "30+", desc: "Nhập học", color: "bg-blue-50 border-blue-200 text-blue-700" },
  { value: "50", label: "50+", desc: "Phổ thông", color: "bg-green-50 border-green-200 text-green-700" },
  { value: "65", label: "65+", desc: "Đại học", color: "bg-amber-50 border-amber-300 text-amber-800" },
  { value: "79", label: "79+", desc: "Cao học", color: "bg-red-50 border-red-300 text-red-700" },
];

export function MOnboardingGate({ children }: { children: React.ReactNode }) {
  // Chỉ kích hoạt màn onboarding/điều khoản cho ứng dụng di động Capacitor Native (iOS / Android)
  // Trên trình duyệt Web, người dùng đi thẳng vào ứng dụng / màn hình đăng nhập
  if (!Capacitor.isNativePlatform()) {
    return <>{children}</>;
  }

  const done = localStorage.getItem(KEY_ONBOARDING) === "1";
  const [phase, setPhase] = React.useState<Phase>(done ? "done" : "welcome");

  const finish = () => {
    localStorage.setItem(KEY_ONBOARDING, "1");
    setPhase("done");
  };

  if (phase === "done") return <>{children}</>;

  return (
    <div className="fixed inset-0 z-[999] overflow-hidden bg-brand-cream">
      {phase === "welcome" && <WelcomeScreen onDone={() => setPhase("personalize")} />}
      {phase === "personalize" && <PersonalizeScreen onDone={() => setPhase("consent")} />}
      {phase === "consent" && <ConsentScreen onDone={finish} />}
    </div>
  );
}

function WelcomeScreen({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-brand-cream p-5">
      <section className="study-hero w-full max-w-md space-y-4 p-6 sm:p-8">
        <BrandLogo size="md" />
        <img src="/kangaroo/welcome.webp" width="700" height="700" alt="" className="study-mascot kangaroo-wave mx-auto w-40" />
        <h1 className="notebook-title">Bắt đầu luyện PTE</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Đặt mục tiêu học, luyện bốn kỹ năng và xem phản hồi sau mỗi bài.
        </p>
        <button type="button" onClick={onDone} className="btn-yellow min-h-11 w-full">
          Tiếp tục <ArrowRight size={17} />
        </button>
      </section>
    </div>
  );
}

function PersonalizeScreen({ onDone }: { onDone: () => void }) {
  const [target, setTarget] = React.useState(localStorage.getItem(KEY_TARGET_SCORE) || "");
  const [examDate, setExamDate] = React.useState(localStorage.getItem(KEY_EXAM_DATE) || "");
  const [step, setStep] = React.useState<"score" | "date">("score");

  const saveAndNext = () => {
    if (target) localStorage.setItem(KEY_TARGET_SCORE, target);
    if (examDate) localStorage.setItem(KEY_EXAM_DATE, examDate);
    onDone();
  };

  return (
    <div
      className="w-full h-full flex flex-col"
    >
      {/* Header */}
      <div className="px-6 pt-16 pb-6 text-center">
        <div className="flex justify-center mb-3">
          {step === "score" ? (
            <Target className="w-10 h-10 text-brand-primary" />
          ) : (
            <Calendar className="w-10 h-10 text-brand-primary" />
          )}
        </div>
        <h2 className="font-display font-semibold text-2xl text-gray-900">
          {step === "score" ? "Mục tiêu của bạn?" : "Ngày thi dự kiến?"}
        </h2>
        <p className="text-sm text-gray-500 mt-2">
          {step === "score"
            ? "App sẽ cá nhân hóa lộ trình học theo mục tiêu điểm số của bạn"
            : "Để app tạo đồng hồ đếm ngược và điều chỉnh cường độ học tập"}
        </p>
      </div>

      <div className="flex-1 px-6 space-y-4">
        {step === "score" ? (
          <div className="grid grid-cols-2 gap-3">
            {TARGET_SCORES.map((ts) => (
              <button
                key={ts.value}
                onClick={() => setTarget(ts.value)}
                className={[
                  "rounded-lg p-4 border-2 text-left transition-all active:scale-[0.97]",
                  target === ts.value
                    ? "border-brand-gold bg-brand-gold-soft "
                    : "border-gray-200 bg-white",
                ].join(" ")}
              >
                <p className="font-display font-semibold text-2xl text-gray-900">{ts.label}</p>
                <p className="text-xs text-gray-500 mt-0.5 font-medium">{ts.desc}</p>
                {target === ts.value && (
                  <div className="mt-2 w-5 h-5 rounded-full bg-brand-gold flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="m-card-elevated rounded-lg p-5">
            <label className="block text-sm font-bold text-gray-700 mb-2">Chọn ngày thi</label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-base text-gray-900 focus:outline-none focus:border-brand-gold"
            />
            {examDate && (() => {
              const days = Math.ceil((new Date(examDate).getTime() - Date.now()) / 86400000);
              return days > 0 ? (
                <div className="mt-3 bg-amber-50 rounded-lg px-4 py-3 text-center">
                  <p className="text-2xl font-semibold text-amber-900">{days}</p>
                  <p className="text-xs text-amber-700 font-medium">ngày còn lại đến kỳ thi</p>
                </div>
              ) : null;
            })()}
          </div>
        )}
      </div>

      <div className="px-6 pb-10 pt-6 space-y-3">
        {step === "score" ? (
          <>
            <button
              onClick={() => setStep("date")}
              disabled={!target}
              className="w-full min-h-[54px] rounded-lg font-bold text-base bg-brand-gold text-white active:scale-[0.97] transition-all disabled:opacity-40"
            >
              Tiếp theo →
            </button>
            <button onClick={onDone} className="w-full text-sm text-gray-400 active:opacity-70">
              Bỏ qua, cài sau trong Profile
            </button>
          </>
        ) : (
          <>
            <button
              onClick={saveAndNext}
              className="w-full min-h-[54px] rounded-lg font-bold text-base bg-brand-gold text-white active:scale-[0.97] transition-all"
            >
              Bắt đầu học ngay
            </button>
            <button onClick={saveAndNext} className="w-full text-sm text-gray-400 active:opacity-70">
              Bỏ qua
            </button>
          </>
        )}
        <p className="text-center text-[11px] text-gray-300 pt-1">
          Bằng cách tiếp tục, bạn đồng ý với Điều khoản sử dụng & Chính sách Bảo mật của PTE Study
        </p>
      </div>
    </div>
  );
}

function ConsentScreen({ onDone }: { onDone: () => void }) {
  const [agreeTerms, setAgreeTerms] = React.useState(false);
  const [agreePrivacy, setAgreePrivacy] = React.useState(false);

  const canContinue = agreeTerms && agreePrivacy;

  const handleContinue = () => {
    if (!canContinue) return;
    localStorage.setItem(KEY_TERMS_ACCEPTED, "1");
    onDone();
  };

  return (
    <div
      className="w-full h-full flex flex-col"
    >
      <div className="px-6 pt-16 pb-4 text-center">
        <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center mx-auto mb-3 text-amber-700">
          <FileText size={24} />
        </div>
        <h2 className="font-display font-semibold text-2xl text-gray-900">
          Đồng ý điều khoản sử dụng
        </h2>
        <p className="text-sm text-gray-500 mt-2">
          Trước khi sử dụng ứng dụng, vui lòng đọc và xác nhận đồng ý các chính sách bên dưới.
        </p>
      </div>

      <div className="flex-1 px-6 space-y-4">
        <div className="m-card-elevated rounded-lg bg-white p-5 space-y-4">
          <button
            onClick={() => window.location.href = "/terms"}
            className="w-full text-left rounded-lg border border-gray-200 px-4 py-3 active:scale-[0.99] transition-all"
          >
            <p className="font-bold text-gray-900">Điều khoản sử dụng</p>
            <p className="text-xs text-gray-500 mt-1">Xem chi tiết điều khoản của PTE Study</p>
          </button>

          <button
            onClick={() => window.location.href = "/privacy"}
            className="w-full text-left rounded-lg border border-gray-200 px-4 py-3 active:scale-[0.99] transition-all"
          >
            <p className="font-bold text-gray-900">Chính sách quyền riêng tư</p>
            <p className="text-xs text-gray-500 mt-1">Xem cách thu thập và sử dụng dữ liệu của bạn</p>
          </button>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 w-4 h-4 accent-amber-500"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
            />
            <span className="text-sm text-gray-700 leading-relaxed">
              Tôi đã đọc và đồng ý với <strong>Điều khoản sử dụng</strong>.
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 w-4 h-4 accent-amber-500"
              checked={agreePrivacy}
              onChange={(e) => setAgreePrivacy(e.target.checked)}
            />
            <span className="text-sm text-gray-700 leading-relaxed">
              Tôi đã đọc và đồng ý với <strong>Chính sách quyền riêng tư</strong>.
            </span>
          </label>
        </div>
      </div>

      <div className="px-6 pb-10 pt-6">
        <button
          onClick={handleContinue}
          disabled={!canContinue}
          className="w-full min-h-[54px] rounded-lg font-bold text-base bg-brand-gold text-white active:scale-[0.97] transition-all disabled:opacity-40"
        >
          Đồng ý và tiếp tục
        </button>
      </div>
    </div>
  );
}
