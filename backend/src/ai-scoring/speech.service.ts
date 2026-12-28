import { Injectable, Logger } from '@nestjs/common';
import { audioPart, GeminiService } from './gemini.service';
import { FLUENCY, PRONUNCIATION } from './descriptors';

export interface SpeechAnalysis {
  transcription: string;
  pronunciation: number;
  fluency: number;
  weakWords: { word: string; sound: string; sound_score: number }[];
  /** Kept with the attempt so a reviewer can see where the marks come from. */
  evidence: Record<string, any>;
}

@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private readonly url = (process.env.PYTHON_SCORER_URL || '').trim().replace(/\/+$/, '').replace(/^(?!https?:\/\/)(?=.)/, 'https://');

  constructor(private gemini: GeminiService) {}

  /** Measured by the speech service; Gemini fills in only what that service could not give. */
  async analyze(audio: Buffer, reference?: string): Promise<SpeechAnalysis> {
    const measured = await this.post('/analyze', { audio_base64: audio.toString('base64'), reference: reference || null });
    if (measured && (measured.pronunciation || !measured.transcription)) {
      return {
        transcription: measured.transcription,
        pronunciation: measured.pronunciation?.band ?? 0,
        fluency: measured.fluency.band,
        weakWords: measured.pronunciation?.weak_words ?? [],
        evidence: { source: 'speech-service', whisper: measured.whisper_model, fluency: measured.fluency, pronunciation: measured.pronunciation },
      };
    }

    const heard = await this.gemini.ask(
      `Listen to this English learner. Write down exactly what you hear, including fillers, repetitions, wrong and unfinished words. Never correct it and never guess what the speaker should have said. If there is no speech, use an empty transcript and 0 for both bands.
Then choose the band that fits each scale best. Describe what you hear before giving each band.
Pronunciation scale: ${PRONUNCIATION}
Oral fluency scale: ${FLUENCY}`,
      { transcript: 'string', pronunciation_reason: 'string', pronunciation: 'number', fluency_reason: 'string', fluency: 'number' },
      [audioPart(audio)],
    );
    return {
      transcription: measured?.transcription || heard.transcript.trim(),
      pronunciation: heard.pronunciation,
      fluency: measured?.fluency.band ?? heard.fluency,
      weakWords: [],
      evidence: { source: 'gemini', pronunciation: { reason: heard.pronunciation_reason }, fluency: measured?.fluency ?? { reason: heard.fluency_reason } },
    };
  }

  /** Transcript of question audio (a clear recording, so no trait marks are needed). */
  async transcribe(audio: Buffer): Promise<string> {
    const measured = await this.post('/transcribe', { audio_base64: audio.toString('base64') });
    if (measured?.text) return measured.text;
    const heard = await this.gemini.ask('Transcribe this English recording word for word.', { transcript: 'string' }, [audioPart(audio)]);
    return heard.transcript.trim();
  }

  private async post(path: string, body: unknown): Promise<any | null> {
    if (!this.url) return null;
    try {
      const res = await fetch(this.url + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      this.logger.warn(`Speech service ${path} failed: ${err instanceof Error ? err.message : err}`);
      return null;
    }
  }
}
