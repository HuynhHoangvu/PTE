import { QUESTION_TYPE_LABELS, type Question } from "../types";
import { parseReadingFibDrag } from "./readingFibDrag";

function shorten(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const prefix = text.slice(0, maxLen - 1);
  const wordBoundary = prefix.lastIndexOf(" ");
  return (wordBoundary > 0 ? prefix.slice(0, wordBoundary) : prefix) + "…";
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim();
}

/** Nối các đoạn JSON kiểu [{ text, isBlank }] thành một dòng đọc được (ô trống → …). */
function previewFromFibJsonArray(raw: string): string | null {
  try {
    const p = JSON.parse(raw);
    if (
      !Array.isArray(p) ||
      p.length === 0 ||
      typeof p[0] !== "object" ||
      p[0] === null ||
      !("isBlank" in p[0])
    ) {
      return null;
    }
    const text = p
      .map((s: { text?: string; isBlank?: boolean }) =>
        s.isBlank ? " … " : s.text != null ? String(s.text) : "",
      )
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Một dòng preview cho card danh sách câu (mobile / web), tránh hiển thị JSON thô cho FIB.
 */
export function getQuestionListPreview(
  question: Pick<Question, "code" | "type" | "title" | "content" | "options">,
  maxLen = 80,
): string {
  const title = stripHtml(question.title ?? "");
  const type = question.type;
  const genericTitle = /^qa(?:\b|[_-])/i.test(title) ||
    title.toLowerCase() === question.code.toLowerCase() ||
    title.toLowerCase() === QUESTION_TYPE_LABELS[type].toLowerCase();
  if (title && !genericTitle) return shorten(title, maxLen);

  // The list should not reveal the transcript of audio-based exercises.
  if (!type.startsWith("READING_") && !type.startsWith("WRITING_") && type !== "SPEAKING_READ_ALOUD") return "";

  if (type === "READING_FIB_R" || type === "READING_FIB_R_W") {
    const { segments } = parseReadingFibDrag(question as Question);
    const text = segments
      .map((s) => (s.kind === "text" ? s.text : " … "))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (text) return shorten(stripHtml(text), maxLen);
  }

  const raw = (question.content || "") as string;
  const fromFib = previewFromFibJsonArray(raw);
  if (fromFib) return shorten(stripHtml(fromFib), maxLen);

  return /^[\s]*[\[{]/.test(raw) ? "" : shorten(stripHtml(raw), maxLen);
}
