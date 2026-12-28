"""Fluency rules on made-up word timings. The speech models are not loaded."""
import sys
import types
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
sys.modules.setdefault("pronunciada", types.SimpleNamespace(Scorer=None))

from core.speech import fluency  # noqa: E402


def speak(text: str, gaps: dict[int, float] | None = None, length: float = 0.35) -> list[dict]:
    """`gaps` holds the silence before a word, by position."""
    now, out = 0.0, []
    for i, word in enumerate(text.split()):
        now += (gaps or {}).get(i, 0.05)
        out.append({"word": word, "start": now, "end": now + length})
        now += length
    return out


SENTENCE = "The city library opened a quiet reading room for students last spring"


class Fluency(unittest.TestCase):
    def test_smooth_speech_gets_the_top_band(self):
        self.assertEqual(fluency(speak(SENTENCE))["band"], 5)

    def test_silence_gets_zero(self):
        self.assertEqual(fluency([])["band"], 0)

    def test_breath_after_a_comma_is_not_a_hesitation(self):
        self.assertEqual(fluency(speak("After the rain, we walked home together", {3: 0.8}))["hesitations"], 0)

    def test_fillers_and_repeated_words_lower_the_band(self):
        r = fluency(speak("The the city um library uh opened a a quiet room"))
        self.assertEqual((r["hesitations"], r["repetitions"]), (2, 2))
        self.assertLessEqual(r["band"], 2)

    def test_long_pauses_lower_the_band(self):
        r = fluency(speak(SENTENCE, {3: 2.0, 7: 2.0}))
        self.assertEqual(r["long_pauses"], 2)
        self.assertLessEqual(r["band"], 1)


if __name__ == "__main__":
    unittest.main()
