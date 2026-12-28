# How scoring works

PTE Study follows the item scores in the [Pearson PTE Academic Test Taker Score Guide](https://www.pearsonpte.com/content/dam/ELL/pte/pearsonpte/pdfs/pte-academic-pdfs/PTE-Academic-Test-Taker-Score-Guide.pdf). The rules live in [`rubric.ts`](../backend/src/scoring/rubric.ts).

**Scores are estimates.** They have not been compared with official results.

## Points per item

| Task | Points |
|---|---|
| Read Aloud | Content 5, pronunciation 5, fluency 5 |
| Repeat Sentence | Content 3, pronunciation 5, fluency 5 |
| Describe Image, Retell Lecture, Group Discussion, Respond to a Situation | Content 6, pronunciation 5, fluency 5 |
| Answer Short Question | 1 |
| Summarize Written Text | Content 4, form 1, grammar 2, vocabulary 2 |
| Write Essay | Content 6, form 2, development 6, grammar 2, linguistic range 6, vocabulary 2, spelling 2 |
| Summarize Spoken Text | Content 4, form 2, grammar 2, vocabulary 2, spelling 2 |
| Fill in the Blanks, Dictation | 1 per correct blank or word |
| Re-order Paragraphs | 1 per correct neighbouring pair |
| Multiple answers, Highlight Incorrect Words | +1 correct, −1 wrong, never below 0 |
| Single answer | 1 |

If content or form scores 0, the whole item scores 0.

Pearson scales Read Aloud content by the length of the text. PTE Study uses a 0–5 scale.

## Who gives the marks

| Part | Method |
|---|---|
| Objective tasks, word counts, form, words read or repeated | Code |
| Transcript | faster-whisper |
| Pronunciation | Pronunciada |
| Fluency | Pauses, fillers, repeated words and speed |
| Content and language | Gemini, using the band descriptors |

- Gemini must quote the learner before giving a content mark. Quotes that are not in the answer are rejected, and the item is flagged for staff.
- If the speech service is down, Gemini listens to the recording.
- If scoring fails, the learner gets the credit back. Keyword-based marks are labelled as rough estimates.
- Staff can change a mark with a reason. The earlier mark is kept.

## The 10–90 estimate

```
10 + 80 × (weighted points earned / weighted points possible)
```

The weight of a task is its maximum points times the usual number of items in a test. This is our own formula. Pearson does not publish theirs.

## Known limits

- The step from Pronunciada accuracy to a 0–5 band is not calibrated.
- Whisper can miss fillers and correct small mistakes in the transcript.
- An item without an answer key is not scored.

## Credits

Pronunciation uses [Pronunciada](https://github.com/moglearn/pronunciada): code under Apache-2.0, model under CC BY 4.0.
