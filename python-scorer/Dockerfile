FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Bake the speech models into the image so the first learner does not wait for a download.
ENV WHISPER_MODEL=base.en
RUN python -c "import os; from faster_whisper import WhisperModel; WhisperModel(os.environ['WHISPER_MODEL'], device='cpu', compute_type='int8'); from pronunciada import Scorer; Scorer('en')"

COPY . .

EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD python -c "import urllib.request, os; urllib.request.urlopen('http://localhost:' + os.environ.get('PORT', '8001') + '/health').read()" || exit 1

# Railway provides PORT; 8001 is the local default.
CMD sh -c "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8001}"
