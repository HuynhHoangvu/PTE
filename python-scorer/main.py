"""
Speech measurement service. It reports what was said and how; the NestJS backend owns the rubric and the marks.
"""
import logging
import os
import tempfile
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env", override=True)

import soundfile as sf
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from core.audio import SAMPLE_RATE, WHISPER_MODEL, decode, transcribe
from core.speech import fluency, pronunciation
from services.answer_key_helpers import find_incorrect_words, generate_sst_model_answer, pick_smw_answer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pte-scorer")

app = FastAPI(title="PTE Study speech service", version="3.0.0")


class AudioRequest(BaseModel):
    audio_base64: str
    audio_mime: str = "audio/webm"


class AnalyzeRequest(AudioRequest):
    reference: Optional[str] = None  # Read Aloud and Repeat Sentence: the text the learner had to say


class FindIncorrectWordsRequest(BaseModel):
    content: str
    transcript: str
    strategy: Optional[str] = "auto"


class GenerateKeywordsRequest(BaseModel):
    transcript: str


class SmwAnswerRequest(BaseModel):
    transcript: str
    content: str
    options: list


def _decode_or_400(audio_base64: str):
    try:
        return decode(audio_base64)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/")
@app.get("/health")
def health():
    return {"status": "ok", "whisper_model": WHISPER_MODEL}


# Plain `def` on purpose: FastAPI runs these in worker threads, so a long recording does not block other learners.
@app.post("/transcribe")
def api_transcribe(req: AudioRequest):
    words = transcribe(_decode_or_400(req.audio_base64))
    text = " ".join(w["word"] for w in words)
    return {"text": text, "transcription": text}


@app.post("/analyze")
def api_analyze(req: AnalyzeRequest):
    audio = _decode_or_400(req.audio_base64)
    words = transcribe(audio)
    text = " ".join(w["word"] for w in words)
    out = {"transcription": text, "words": words, "whisper_model": WHISPER_MODEL, "fluency": fluency(words), "pronunciation": None}
    if not words:
        return out

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        path = tmp.name
    try:
        sf.write(path, audio, SAMPLE_RATE)
        out["pronunciation"] = pronunciation(path, req.reference or text)
    except Exception:
        # The backend falls back to Gemini for this trait, so the attempt still gets a score.
        logger.exception("Pronunciation scoring failed")
    finally:
        os.unlink(path)
    return out


@app.post("/find-incorrect-words")
async def api_find_incorrect_words(req: FindIncorrectWordsRequest):
    return {"incorrect_words": await find_incorrect_words(req.content, req.transcript, req.strategy or "auto")}


@app.post("/generate-keywords")
async def api_generate_keywords(req: GenerateKeywordsRequest):
    answer = await generate_sst_model_answer(req.transcript)
    if not answer:
        raise HTTPException(status_code=422, detail="Empty response from Gemini")
    return {"keywords": answer}


@app.post("/smw-answer")
async def api_smw_answer(req: SmwAnswerRequest):
    return {"answer": await pick_smw_answer(req.transcript, req.content, req.options)}
