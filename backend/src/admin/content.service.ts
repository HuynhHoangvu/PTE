import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { In, Repository } from 'typeorm';
import { Actor, AuditService } from '../audit/audit.service';
import { questionIds } from '../mock-test/mock-result.service';
import { MockTest } from '../mock-test/mock-test.entity';
import { Question, QuestionSkill, QuestionType } from '../questions/question.entity';
import { itemProblems, Problem } from '../scoring/readiness';
import { needsAi, RULES } from '../scoring/rubric';
import { ImportQuestionsDto, MockTestDto, PageQuery, QuestionDto, QuestionListQuery } from './admin.dto';

const CHECK_FIELDS = ['id', 'code', 'type', 'title', 'content', 'audioUrl', 'imageUrl', 'options', 'correctAnswer'] as (keyof Question)[];
const LABELLED = new Set<QuestionType>(Object.values(QuestionType).filter((t) => /MCQ|HIGHLIGHT_CORRECT|MISSING_WORD|RE_ORDER/.test(t)));
const skillOf = (type: QuestionType) => type.split('_')[0] as QuestionSkill;
const sectionOf = (type: QuestionType) => skillOf(type).toLowerCase() as keyof MockTest['sections'];

@Injectable()
export class AdminContentService {
  private cache: { at: number; problems: Map<string, Problem[]> } | null = null;

  constructor(
    @InjectRepository(Question) private questions: Repository<Question>,
    @InjectRepository(MockTest) private tests: Repository<MockTest>,
    private audit: AuditService,
  ) {}

  /** Items that cannot be shown or marked. Reads the whole bank, so the answer is kept for a minute. */
  async problems(): Promise<Map<string, Problem[]>> {
    if (this.cache && Date.now() - this.cache.at < 60_000) return this.cache.problems;
    const all = await this.questions.find({ where: { isArchived: false }, select: CHECK_FIELDS });
    const problems = new Map(all.map((q) => [q.id, itemProblems(q)] as const).filter(([, p]) => p.length));
    this.cache = { at: Date.now(), problems };
    return problems;
  }

  // Questions

  private filtered(q: QuestionListQuery, broken: string[] | null) {
    const qb = this.questions.createQueryBuilder('q').where('q.isArchived = :archived', { archived: q.archived ?? false });
    if (q.type) qb.andWhere('q.type = :type', { type: q.type });
    if (q.skill) qb.andWhere('q.skill = :skill', { skill: q.skill });
    if (q.level) qb.andWhere('q.level = :level', { level: q.level });
    if (q.search) qb.andWhere('(q.code ILIKE :s OR q.title ILIKE :s OR q.content ILIKE :s)', { s: `%${q.search}%` });
    if (broken) qb.andWhere('q.id = ANY(:broken)', { broken });
    return qb.orderBy('q.code', 'ASC').addOrderBy('q.id');
  }

  async listQuestions(q: QuestionListQuery) {
    const problems = await this.problems();
    const [rows, total] = await this.filtered(q, q.broken ? [...problems.keys()] : null).skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return { data: rows.map((x) => ({ ...x, problems: problems.get(x.id) ?? [] })), total, page: q.page, limit: q.limit };
  }

  /** Every matching question, in the same shape the import accepts. */
  async exportQuestions(q: QuestionListQuery) {
    const rows = await this.filtered(q, q.broken ? [...(await this.problems()).keys()] : null).getMany();
    return rows.map((x) => ({
      code: x.code, type: x.type, title: x.title, content: x.content, transcript: x.transcript, audioUrl: x.audioUrl, imageUrl: x.imageUrl,
      options: x.options, correctAnswer: x.correctAnswer, suggestedAnswer: x.suggestedAnswer, tips: x.tips, level: x.level,
      isTrending: x.isTrending, isRepeated: x.isRepeated, prepTime: x.prepTime, responseTime: x.responseTime,
    }));
  }

  async getQuestion(id: string) {
    const q = await this.questions.findOneBy({ id });
    if (!q) throw new NotFoundException('Không tìm thấy câu hỏi');
    return { ...q, problems: itemProblems(q) };
  }

  /** The key must point at choices that exist, otherwise every learner is marked wrong. */
  private checkAnswer(dto: QuestionDto): string | null {
    if (!LABELLED.has(dto.type)) return null;
    const options = dto.options ?? [];
    const labels = options.map((o) => o?.label);
    if (options.some((o) => typeof o?.label !== 'string' || typeof o?.text !== 'string' || !o.text.trim())) return 'Mỗi lựa chọn cần có nhãn và nội dung';
    if (new Set(labels).size !== labels.length) return 'Nhãn lựa chọn bị trùng';
    const answer = dto.correctAnswer;
    const key = answer == null ? [] : Array.isArray(answer) ? answer : typeof answer === 'object' ? [answer.label ?? answer.answer].filter(Boolean) : [answer];
    const unknown = key.filter((k) => !labels.includes(k));
    if (unknown.length) return `Đáp án ${unknown.join(', ')} không có trong các lựa chọn`;
    if (dto.type === QuestionType.READING_RE_ORDER_PARAGRAPH && key.length && new Set(key).size !== labels.length) return 'Thứ tự đúng phải có đủ mọi đoạn, mỗi đoạn một lần';
    return null;
  }

  async saveQuestion(dto: QuestionDto, actor: Actor, id?: string) {
    const wrong = this.checkAnswer(dto);
    if (wrong) throw new BadRequestException(wrong);
    const before = id ? await this.getQuestion(id) : null;
    const same = await this.questions.findOneBy({ code: dto.code });
    if (same && same.id !== id) throw new ConflictException(`Mã ${dto.code} đã có`);
    const saved = await this.questions.save(this.questions.create({ ...(id && { id }), ...dto, skill: skillOf(dto.type) }));
    this.cache = null;
    const changed = Object.keys(dto).filter((k) => JSON.stringify(before?.[k] ?? null) !== JSON.stringify(dto[k] ?? null));
    await this.audit.log(actor, id ? 'question.update' : 'question.create', dto.code, { changed });
    return this.getQuestion(saved.id);
  }

  async importQuestions({ rows, dryRun }: ImportQuestionsDto, actor: Actor) {
    const existing = new Map(
      (await this.questions.find({ where: { code: In(rows.map((r) => String(r.code ?? '').trim())) }, select: ['id', 'code'] })).map((q) => [q.code, q.id]),
    );
    const seen = new Set<string>();
    const report: { row: number; code: string; action: 'create' | 'update' | 'error'; errors: string[] }[] = [];
    const ready: Partial<Question>[] = [];
    for (const [i, raw] of rows.entries()) {
      const dto = plainToInstance(QuestionDto, raw);
      const errors = (await validate(dto, { whitelist: true })).flatMap((e) => Object.values(e.constraints ?? { [e.property]: `${e.property} không hợp lệ` }));
      const wrong = errors.length ? null : this.checkAnswer(dto);
      if (wrong) errors.push(wrong);
      if (seen.has(dto.code)) errors.push('Mã bị lặp trong tệp');
      seen.add(dto.code);
      const id = existing.get(dto.code);
      report.push({ row: i + 1, code: String(dto.code ?? ''), action: errors.length ? 'error' : id ? 'update' : 'create', errors });
      if (!errors.length) ready.push({ ...(id && { id }), ...dto, skill: skillOf(dto.type) });
    }
    if (!dryRun) {
      if (ready.length !== rows.length) throw new BadRequestException('Tệp còn dòng lỗi. Hãy sửa rồi nhập lại.');
      await this.questions.save(this.questions.create(ready), { chunk: 100 });
      this.cache = null;
      await this.audit.log(actor, 'question.import', `${ready.length} câu`, {
        created: report.filter((r) => r.action === 'create').length, updated: report.filter((r) => r.action === 'update').length,
      });
    }
    return { report, saved: !dryRun };
  }

  async archiveQuestion(id: string, archived: boolean, actor: Actor) {
    const q = await this.getQuestion(id);
    await this.questions.update(id, { isArchived: archived });
    this.cache = null;
    await this.audit.log(actor, archived ? 'question.archive' : 'question.restore', q.code);
    return this.getQuestion(id);
  }

  // Mock tests

  async listTests(q: PageQuery & { archived?: boolean }) {
    const qb = this.tests.createQueryBuilder('t').where('t.isArchived = :a', { a: q.archived ?? false }).orderBy('t.code').skip((q.page - 1) * q.limit).take(q.limit);
    if (q.search) qb.andWhere('(t.code ILIKE :s OR t.title ILIKE :s)', { s: `%${q.search}%` });
    const [tests, total] = await qb.getManyAndCount();
    return { data: await Promise.all(tests.map((t) => this.describeTest(t))), total, page: q.page, limit: q.limit };
  }

  async getTest(id: string) {
    const t = await this.tests.findOneBy({ id });
    if (!t) throw new NotFoundException('Không tìm thấy đề');
    return this.describeTest(t);
  }

  /** Compares a test with the real structure and lists the items learners will not see. */
  private async describeTest(t: MockTest) {
    const ids = questionIds(t.sections);
    const found = ids.length ? await this.questions.find({ where: { id: In(ids) }, select: CHECK_FIELDS }) : [];
    const byId = new Map(found.map((q) => [q.id, q]));
    const items = ids.map((id) => {
      const q = byId.get(id);
      return q ? { id, code: q.code, type: q.type, title: q.title, problems: itemProblems(q) } : { id, code: null, type: null, title: null, problems: ['missing'] };
    });
    const usable = items.filter((i) => !i.problems.length);
    const structure = Object.values(QuestionType).map((type) => {
      const [min, max] = RULES[type].count;
      return { type, count: usable.filter((i) => i.type === type).length, min, max };
    }).filter((s) => s.count < s.min || s.count > s.max);
    return { ...t, items, structure, creditsNeeded: usable.filter((i) => needsAi(i.type)).length };
  }

  /** Random draft with the item counts of a real test. Reports types the bank cannot fill. Nothing is saved. */
  async draftTest() {
    const problems = await this.problems();
    const bank = await this.questions.find({ where: { isArchived: false }, select: ['id', 'code', 'type', 'title'] });
    const sections: MockTest['sections'] = { speaking: [], writing: [], reading: [], listening: [] };
    const items = [];
    const missing = [];
    for (const type of Object.values(QuestionType)) {
      const [min, max] = RULES[type].count;
      const pool = bank.filter((q) => q.type === type && !problems.has(q.id));
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const picked = pool.slice(0, min);
      if (picked.length < min) missing.push({ type, count: picked.length, min, max });
      sections[sectionOf(type)].push(...picked.map((q) => q.id));
      items.push(...picked.map((q) => ({ ...q, problems: [] })));
    }
    return { sections, items, missing, durationMinutes: 135 };
  }

  async saveTest(dto: MockTestDto, actor: Actor, id?: string) {
    if (id) await this.getTest(id);
    const same = await this.tests.findOneBy({ code: dto.code });
    if (same && same.id !== id) throw new ConflictException(`Mã đề ${dto.code} đã có`);
    const found = new Map((await this.questions.find({ where: { id: In(questionIds(dto.sections)) }, select: ['id', 'code', 'type'] })).map((q) => [q.id, q]));
    for (const [section, list] of Object.entries(dto.sections) as [keyof MockTest['sections'], string[]][]) {
      if (new Set(list).size !== list.length) throw new BadRequestException(`Phần ${section} có câu bị lặp`);
      for (const qid of list) {
        const q = found.get(qid);
        if (!q) throw new BadRequestException(`Phần ${section} có câu không còn trong ngân hàng`);
        if (sectionOf(q.type) !== section) throw new BadRequestException(`Câu ${q.code} không thuộc phần ${section}`);
      }
    }
    const saved = await this.tests.save(this.tests.create({ ...(id && { id }), ...dto, updatedYear: String(new Date().getFullYear()) }));
    await this.audit.log(actor, id ? 'mock.update' : 'mock.create', dto.code, { items: questionIds(dto.sections).length, isActive: dto.isActive });
    return this.getTest(saved.id);
  }

  async archiveTest(id: string, archived: boolean, actor: Actor) {
    const t = await this.getTest(id);
    await this.tests.update(id, { isArchived: archived });
    await this.audit.log(actor, archived ? 'mock.archive' : 'mock.restore', t.code);
    return this.getTest(id);
  }
}
