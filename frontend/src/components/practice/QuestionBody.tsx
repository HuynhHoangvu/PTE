import type { ReactNode } from "react";
import type { Question, QuestionType } from "../../types";
import { AudioPlayer } from "../ui";
import {
  AudioTextAnswer, AudioWithMic, DescribeImage, FillInBlanksReading, FillInBlanksRW, HighlightIncorrectWords,
  ListeningFIB, MCQuestion, ReadAloud, ReorderParagraphs, RepeatSentence, WritingTask,
} from "./QuestionTypes";

const withAudio = (q: Question, body: ReactNode) => (
  <div className="space-y-3 pt-3 sm:space-y-4">
    <div className="mx-3 rounded-lg border border-gray-100 bg-gray-50/60 p-2 sm:mx-5 sm:p-3">
      <AudioPlayer src={q.audioUrl} countdownSeconds={7} showSpeedControl />
    </div>
    {body}
  </div>
);
/** The stem of these types would give the recording away. */
const withoutStem = (q: Question): Question => ({ ...q, content: undefined, title: undefined });

const BODY: Record<QuestionType, (q: Question) => ReactNode> = {
  SPEAKING_READ_ALOUD: (q) => <ReadAloud question={q} />,
  SPEAKING_REPEAT_SENTENCE: (q) => <RepeatSentence question={q} />,
  SPEAKING_DESCRIBE_IMAGE: (q) => <DescribeImage question={q} />,
  SPEAKING_RETELL_LECTURE: (q) => <AudioWithMic question={q} />,
  SPEAKING_ANSWER_SHORT_QUESTION: (q) => <AudioWithMic question={q} />,
  SPEAKING_SUMMARISE_GROUP_DISCUSSION: (q) => <AudioWithMic question={q} />,
  SPEAKING_RESPOND_TO_SITUATION: (q) => <AudioWithMic question={q} />,
  WRITING_SUMMARIZE_WRITTEN_TEXT: (q) => <WritingTask question={q} />,
  WRITING_ESSAY: (q) => <WritingTask question={q} />,
  READING_FIB_R_W: (q) => <FillInBlanksRW question={q} />,
  READING_FIB_R: (q) => <FillInBlanksReading question={q} />,
  READING_RE_ORDER_PARAGRAPH: (q) => <ReorderParagraphs question={q} />,
  READING_MCQ_MULTIPLE_ANSWER: (q) => <MCQuestion question={q} multiple />,
  READING_MCQ_SINGLE_ANSWER: (q) => <MCQuestion question={q} />,
  LISTENING_SUMMARIZE_SPOKEN_TEXT: (q) => <AudioTextAnswer question={q} />,
  LISTENING_DICTATION: (q) => <AudioTextAnswer question={q} />,
  LISTENING_FIB_L: (q) => <ListeningFIB question={q} />,
  LISTENING_HIGHLIGHT_INCORRECT_WORD: (q) => <HighlightIncorrectWords question={q} />,
  LISTENING_MCQ_MULTIPLE_ANSWER: (q) => withAudio(q, <MCQuestion question={q} multiple />),
  LISTENING_MCQ_SINGLE_ANSWER: (q) => withAudio(q, <MCQuestion question={q} />),
  LISTENING_HIGHLIGHT_CORRECT_SUMMARY: (q) => withAudio(q, <MCQuestion question={withoutStem(q)} />),
  LISTENING_SELECT_MISSING_WORD: (q) => withAudio(q, <MCQuestion question={withoutStem(q)} />),
};

export function QuestionBody({ question }: { question: Question }) {
  return <>{BODY[question.type]?.(question)}</>;
}
