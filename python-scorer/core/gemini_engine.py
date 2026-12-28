import os

from google import genai
from google.genai import types

_FLASH = "gemini-3.5-flash"


def generate(prompt: str, temperature: float = 0.1) -> str:
    """The client is created per call, so speech analysis still runs on a server without a Gemini key."""
    client = genai.Client(api_key=os.getenv("GEMINI_API_KEY", ""))
    response = client.models.generate_content(
        model=_FLASH, contents=prompt, config=types.GenerateContentConfig(temperature=temperature)
    )
    return (response.text or "").strip()
