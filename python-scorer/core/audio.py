"""Decode learner audio and turn it into words with timestamps."""
import base64
import os
import subprocess
import threading

import numpy as np
from faster_whisper import WhisperModel

SAMPLE_RATE = 16000
MAX_SECONDS = 600
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "base.en")

_model = None
_lock = threading.Lock()


def whisper():
    global _model
    with _lock:
        if _model is None:
            _model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    return _model


def decode(audio_base64: str) -> np.ndarray:
    """Any browser format to 16 kHz mono float32. Raises ValueError when it is not audio."""
    raw = base64.b64decode(audio_base64.split(",")[-1])
    run = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", "pipe:0", "-t", str(MAX_SECONDS), "-ar", str(SAMPLE_RATE), "-ac", "1", "-f", "f32le", "-"],
        input=raw, capture_output=True,
    )
    audio = np.frombuffer(run.stdout, dtype=np.float32)
    if run.returncode != 0 or audio.size == 0:
        raise ValueError("Audio could not be decoded")
    return audio


def transcribe(audio: np.ndarray) -> list[dict]:
    """
    Words as heard. The expected answer is never passed in: a prompt containing it makes
    Whisper report words the learner did not say.
    """
    segments, _ = whisper().transcribe(
        audio, language="en", beam_size=5, temperature=0, word_timestamps=True,
        vad_filter=True, condition_on_previous_text=False,
    )
    return [
        {"word": w.word.strip(), "start": round(w.start, 2), "end": round(w.end, 2), "confidence": round(w.probability, 2)}
        for s in segments for w in (s.words or [])
    ]
