import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenerativeAI, Part, SchemaType } from '@google/generative-ai';

export type Field = 'string' | 'number' | 'boolean' | 'strings' | Record<string, 'string'>;

const MODEL = 'gemini-3.5-flash';
const TIMEOUT_MS = 60_000;

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  /**
   * Structured answer from Gemini. `fields` keeps its order, so evidence listed before a mark is also written
   * before it. Throws after one retry: callers must never turn a failure into a score.
   */
  async ask(prompt: string, fields: Record<string, Field>, media: Part[] = []): Promise<Record<string, any>> {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) throw new Error('GEMINI_API_KEY is not configured');
    const model = new GoogleGenerativeAI(key).getGenerativeModel(
      {
        model: MODEL,
        generationConfig: { temperature: 0, maxOutputTokens: 8192, responseMimeType: 'application/json', responseSchema: schema(fields) },
      },
      { timeout: TIMEOUT_MS },
    );
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await model.generateContent([...media, { text: prompt }]);
        const json = JSON.parse(res.response.text());
        const missing = Object.keys(fields).filter((k) => json[k] === undefined);
        if (missing.length) throw new Error(`missing fields: ${missing.join(', ')}`);
        return json;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Gemini attempt ${attempt} failed: ${msg.slice(0, 300)}`);
        if (attempt === 2) throw err;
      }
    }
  }
}

function schema(fields: Record<string, Field>): any {
  const one = (f: Field): any => {
    if (f === 'string') return { type: SchemaType.STRING };
    if (f === 'number') return { type: SchemaType.NUMBER };
    if (f === 'boolean') return { type: SchemaType.BOOLEAN };
    if (f === 'strings') return { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } };
    return { type: SchemaType.ARRAY, items: schema(f) };
  };
  const names = Object.keys(fields);
  return {
    type: SchemaType.OBJECT,
    properties: Object.fromEntries(names.map((n) => [n, one(fields[n])])),
    required: names,
    propertyOrdering: names,
  };
}

/** Phones record MP4, browsers WebM. Sending the wrong type makes the model misread the file. */
export function audioPart(buffer: Buffer): Part {
  const head = buffer.subarray(0, 12).toString('latin1');
  const mimeType = head.includes('ftyp') ? 'audio/mp4' : head.startsWith('RIFF') ? 'audio/wav' : head.startsWith('OggS') ? 'audio/ogg'
    : head.startsWith('ID3') || buffer[0] === 0xff ? 'audio/mp3' : 'audio/webm';
  return { inlineData: { mimeType, data: buffer.toString('base64') } };
}
