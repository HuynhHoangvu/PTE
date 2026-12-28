import { Coins } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { canBuyHere, useCredits } from "../../hooks/useCredits";
import { useTranslation } from "../../stores/languageStore";
import { hideNoCredits, useNoCredits } from "../../stores/noCreditsStore";
import { Button } from "../ui";

/** Remaining AI scorings. Hidden for people who are not charged. */
export function CreditsChip() {
  const { language } = useTranslation();
  const credits = useCredits();
  if (!credits || credits.unlimited) return null;
  return (
    <Link to="/credits" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-mint px-3 py-1.5 text-xs font-bold text-brand-primary hover:bg-brand-gold-light">
      <Coins size={14} aria-hidden="true" />
      <span className="tabular-nums">{credits.credits}</span> {language === "vi" ? "lượt chấm" : "AI scores"}
    </Link>
  );
}

/** Shown on top of the current screen, so an answer that was not accepted is still there afterwards. */
export function NoCreditsDialog() {
  const { open } = useNoCredits();
  const navigate = useNavigate();
  const vi = useTranslation().language === "vi";
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-6" onClick={hideNoCredits}>
      <div role="alertdialog" aria-labelledby="no-credits" className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <Coins size={32} className="mx-auto text-brand-primary" />
        <h2 id="no-credits" className="font-display text-lg font-extrabold">{vi ? "Hết lượt chấm AI" : "No AI scores left"}</h2>
        <p className="text-sm text-gray-600">
          {vi ? "Bài làm vẫn còn trên màn hình. Trắc nghiệm, điền từ và chính tả vẫn chấm miễn phí." : "Your answer is still on the screen. Multiple choice, blanks and dictation stay free."}
        </p>
        <div className="flex gap-2.5">
          <Button variant="ghost" className="flex-1" onClick={hideNoCredits}>{vi ? "Để sau" : "Later"}</Button>
          {canBuyHere && <Button className="flex-1" onClick={() => { hideNoCredits(); navigate("/credits"); }}>{vi ? "Mua thêm" : "Buy more"}</Button>}
        </div>
      </div>
    </div>
  );
}
