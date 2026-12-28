import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Question } from '../questions/question.entity';
import { SpeechService } from './speech.service';

const MAX_BYTES = 20 * 1024 * 1024;

@Injectable()
export class SourceMaterialService {
  private readonly logger = new Logger(SourceMaterialService.name);

  constructor(
    @InjectRepository(Question) private questions: Repository<Question>,
    private speech: SpeechService,
  ) {}

  /**
   * What the learner heard. Imported questions often have audio but no transcript, so the first
   * attempt creates it once and later attempts reuse it.
   */
  async transcript(q: Question): Promise<string> {
    const known = q.transcript?.trim() || String(q.correctAnswer?.transcript ?? '').trim();
    if (known) return known;
    if (!q.audioUrl) throw new Error(`Question ${q.code} has no audio or transcript to mark against`);
    const text = await this.speech.transcribe(await this.load(q.audioUrl));
    if (!text) throw new Error(`Question ${q.code}: the audio could not be transcribed`);
    await this.questions.update(q.id, { transcript: text });
    this.logger.log(`Stored a transcript for question ${q.code}`);
    return text;
  }

  /** File referenced by a question: an https link or something under /uploads. */
  async load(url: string): Promise<Buffer> {
    if (url.startsWith('/uploads/')) {
      const root = path.resolve(process.cwd(), 'uploads');
      const file = path.resolve(process.cwd(), url.slice(1));
      if (!file.startsWith(root + path.sep)) throw new Error('File is outside the uploads folder');
      return fs.readFile(file);
    }
    if (!url.startsWith('https://')) throw new Error(`Unsupported media address: ${url.slice(0, 40)}`);
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Media returned HTTP ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > MAX_BYTES) throw new Error('Media file is too large');
    return buffer;
  }
}
