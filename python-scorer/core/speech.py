"""Pronunciation and oral fluency on Pearson's 0-5 scale."""
import re
import threading

import numpy as np
from pronunciada import Scorer

_scorer = None
_lock = threading.Lock()

# Pronunciada's sentence accuracy (0-1) to a 0-5 band. Our own mapping, not calibrated against real PTE results.
_ACCURACY = [0.40, 0.50, 0.60, 0.70, 0.80, 0.88]

FILLERS = {"um", "umm", "uh", "uhh", "uhm", "er", "erm", "ah", "hmm", "mm"}
HESITATION = 0.5  # seconds of silence inside a phrase
CLAUSE_PAUSE = 0.9  # a breath after punctuation is normal up to here
LONG_PAUSE = 1.5


def scorer():
    global _scorer
    with _lock:
        if _scorer is None:
            _scorer = Scorer("en")
    return _scorer


def _key(word: str) -> str:
    return re.sub(r"[^a-z0-9']", "", word.lower())


def pronunciation(path: str, text: str) -> dict:
    """`text` is what the learner was heard saying, or the prompt they had to read or repeat."""
    result = scorer().score(path, text)
    said = [w for w in result.words if not w.omitted]
    accuracy = float(result.scores["accuracy"])
    band = float(np.interp(accuracy, _ACCURACY, [0, 1, 2, 3, 4, 5]))
    weak = []
    for w in said:
        phone = min(w.phones, key=lambda p: p.score, default=None)
        if phone is not None and (w.prob < 0.5 or phone.score < 0.8):
            weak.append({"word": w.text, "score": round(float(w.score), 2), "sound": phone.ipa, "sound_score": round(float(phone.score), 2)})
    weak.sort(key=lambda w: (w["score"], w["sound_score"]))
    return {"band": round(band, 1), "accuracy": round(accuracy, 3), "weak_words": weak[:8], "model": "pronunciada-1.6.0"}


def fluency(words: list[dict]) -> dict:
    """
    Counts what the official descriptors talk about: hesitations, repetitions, false starts and long pauses.
    shortcut: Whisper drops some fillers, so "um" is often seen only as a gap. Revisit once real recordings are rated.
    """
    if not words:
        return {"band": 0, "hesitations": 0, "long_pauses": 0, "repetitions": 0, "words_per_minute": 0}

    hesitations = long_pauses = repetitions = 0
    for prev, cur in zip(words, words[1:]):
        gap = cur["start"] - prev["end"]
        allowed = CLAUSE_PAUSE if re.search(r"[.,;:?!]$", prev["word"]) else HESITATION
        if gap >= LONG_PAUSE:
            long_pauses += 1
        elif gap >= allowed:
            hesitations += 1
        if _key(prev["word"]) and _key(prev["word"]) == _key(cur["word"]) and not _key(cur["word"]).isdigit():
            repetitions += 1
    hesitations += sum(_key(w["word"]) in FILLERS for w in words)

    minutes = max(words[-1]["end"] - words[0]["start"], 0.5) / 60
    wpm = round(len(words) / minutes)
    # The descriptors describe one utterance; a 40-second turn holds several.
    breaks = (hesitations + repetitions) / max(1.0, len(words) / 25)
    longs = long_pauses / max(1.0, len(words) / 50)

    if breaks == 0 and longs == 0 and wpm >= 110:
        band = 5
    elif breaks <= 1 and longs == 0 and wpm >= 95:
        band = 4
    elif breaks <= 2.5 and longs == 0 and wpm >= 80:
        band = 3
    elif breaks <= 3.5 and longs <= 1 and wpm >= 60:
        band = 2
    elif longs <= 2 and wpm >= 40:
        band = 1
    else:
        band = 0
    return {"band": band, "hesitations": hesitations, "long_pauses": long_pauses, "repetitions": repetitions, "words_per_minute": wpm}
