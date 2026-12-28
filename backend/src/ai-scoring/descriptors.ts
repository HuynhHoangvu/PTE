import { QuestionType as T } from '../questions/question.entity';

/** Pearson's band descriptors, shortened in our own words. Page numbers refer to the 2026 Test Taker Score Guide. */

const LANGUAGE_AND_FLOW = `Language and organisation move with the band: 6 varied, precise and very well connected; 5 varied and connected; 4 enough for basic description with repetition and weak links; 3 narrow, mostly unconnected ideas; 2 limited and hard to follow; 1 isolated words.`;

const summaryOfSpeech = (source: string, extra = '') => `6: full understanding of the ${source}; main ideas put seamlessly in the learner's own words and important points expanded with specifics.
5: main ideas and some important details, mostly in own words, small inconsistencies only.
4: some main ideas and details, but a few inaccuracies or too much weight on minor points; some success in using own words.
3: some ideas, not fully accurate, main and minor points not told apart, irrelevant or copied phrases.
2: mostly inaccurate or incomplete, main ideas missing, relies on repeated phrases from the source.
1: isolated words and phrases with no meaningful message.
0: too limited to judge, off topic, or largely a memorised template.
${extra}${LANGUAGE_AND_FLOW}`;

const SUMMARY_TEXT = `4: complete summary; effective paraphrase; every main idea correctly identified and combined; smooth, varied connectives.
3: adequate summary; main ideas correct with minor omissions; paraphrase uneven or extra detail gets in the way; simple connectives work.
2: partial summary; main points not separated from detail; relies heavily on phrases copied from the source.
1: relevant but not really summarised; disconnected ideas or excerpts; main ideas missing or wrong.
0: too limited, shows no understanding of the source, or largely a memorised template.`;

export const CONTENT_BANDS: Partial<Record<T, string>> = {
  // pp. 18-19
  [T.SPEAKING_DESCRIBE_IMAGE]: `6: full and accurate; explains relationships between features; a listener could build the complete picture.
5: main features accurate, some relationships named; only minor details missing or wrong.
4: some accurate simple descriptions and basic relationships, but not all main features covered.
3: mainly superficial with minor inaccuracies; a listener could picture elements, not the whole.
2: minimal and superficial, some inaccuracies.
1: disconnected elements or a bare list of points without description.
0: too limited to judge, off topic, or largely a memorised template that would fit any image.
${LANGUAGE_AND_FLOW}`,
  // pp. 21-23
  [T.SPEAKING_RETELL_LECTURE]: summaryOfSpeech('lecture'),
  // pp. 25-27
  [T.SPEAKING_SUMMARISE_GROUP_DISCUSSION]: summaryOfSpeech(
    'discussion',
    `Also look at the speakers' views: 6 explores how they relate and brings them together; 5 notes some relationships; 4 reports individuals with basic comparison; 3 misses the direction of the conversation.\n`,
  ),
  // pp. 29-30
  [T.SPEAKING_RESPOND_TO_SITUATION]: `6: fully achieves the communication goal with full regard to the context; natural, flexible, appropriate and persuasive beyond the wording of the prompt.
5: achieves the goal with some regard to context; only minor omissions; clear and appropriate language.
4: partly achieves the goal; some omissions or misreadings; language adequate and appropriate.
3: achieves only the most basic part; limited or partly inappropriate expression; may repeat the prompt.
2: some relevant content but the goal or the specifics are not addressed, or it leans heavily on the prompt's wording.
1: does not show understanding of the situation, or gives a bare one-line response with no support.
0: too limited to judge, off topic, or largely a memorised template.`,
  // pp. 32-33
  [T.WRITING_SUMMARIZE_WRITTEN_TEXT]: SUMMARY_TEXT,
  // pp. 41-42
  [T.LISTENING_SUMMARIZE_SPOKEN_TEXT]: SUMMARY_TEXT,
  // pp. 34-35
  [T.WRITING_ESSAY]: `6: addresses the prompt in depth; reformulates the issue in own words; convincing support and relevant examples throughout.
5: adequate, persuasive argument; main points highlighted with relevant support, minor exceptions.
4: addresses the main point and is generally convincing but lacks depth; support is uneven.
3: relevant, but main points not addressed adequately; support often missing or unsuitable.
2: superficial, generic statements or over-reliance on the prompt's wording; few supporting details.
1: incomplete understanding; generic, repetitive or copied phrasing; support disjointed.
0: does not deal with the prompt, or largely a memorised template.`,
};

// p. 36 (development, structure and coherence) and pp. 38-39 (general linguistic range)
export const ESSAY_STRUCTURE = `6: effective logical structure, clear introduction, body and conclusion, ideas flow between and within paragraphs.
5: appropriate structure that is easy to follow; clear introduction and conclusion; minor lapses in linking.
4: conventional structure present but not always; some paragraphs or links are weak.
3: traces of structure; ideas listed or loosely connected; introduction or conclusion weak or missing.
2: little structure; points disconnected and hard to follow.
1: disconnected ideas, no hierarchy.
0: no recognisable structure.`;

export const ESSAY_LINGUISTIC = `6: wide variety of expressions used with ease and precision; no sign of limitation; any errors are rare.
5: varied expressions convey ideas clearly; occasional errors that do not reduce clarity.
4: enough range to express ideas with some limits; complex ideas may be less clear.
3: narrow range, simple expressions repeated; errors sometimes cause doubt.
2: limited vocabulary and simple expressions dominate; meaning often unclear.
1: very restricted; meaning mostly lost.
0: meaning not accessible.`;

export const GRAMMAR = `2: correct structures (a rare slip is acceptable). 1: errors that do not hinder communication. 0: errors that could hinder communication.`;
// p. 37: Write Essay uses a stricter grammar scale than the summaries.
export const ESSAY_GRAMMAR = `2: consistent control of complex language, errors rare and hard to spot. 1: relatively high control, no mistake that would cause misunderstanding. 0: mainly simple structures and/or several basic mistakes.`;
export const VOCABULARY = `2: appropriate word choice. 1: lexical errors that do not hinder communication. 0: word choice that could hinder communication.`;
// p. 39: and its own vocabulary scale.
export const ESSAY_VOCABULARY = `2: good command of a broad range, including idiomatic expressions. 1: good range for general academic topics; gaps cause some imprecision. 0: mainly basic vocabulary, not enough for the topic.`;

// pp. 45-46
export const PRONUNCIATION = `5: all sounds easily understood, stress correct in words and sentences. 4: clear; a few minor distortions that never affect understanding. 3: most sounds correct; consistent errors make a few words unclear. 2: some sounds consistently wrong; at least two thirds intelligible. 1: many sounds wrong; about one third hard to understand. 0: more than half unintelligible.`;
export const FLUENCY = `5: smooth rhythm, no hesitation, repetition or false start. 4: acceptable rhythm, at most one of these. 3: uneven but mostly continuous phrases, no long pause. 2: staccato, two or three hesitations or one long pause. 1: irregular phrasing, several hesitations or false starts, one or two long pauses. 0: slow and laboured, mostly isolated words.`;
