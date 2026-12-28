import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { INestApplication, Logger } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole } from '../src/users/user.entity';
import { QuestionType } from '../src/questions/question.entity';

/** Starts the real app on a new, empty database named TEST_DB_NAME (default pte_test). Needs a running PostgreSQL. */
export async function startApp() {
  const name = process.env.TEST_DB_NAME || 'pte_test';
  if (!/^[a-z_]*test[a-z_]*$/.test(name)) throw new Error('TEST_DB_NAME must contain "test": this database is dropped');
  delete process.env.DATABASE_URL;
  Object.assign(process.env, { NODE_ENV: 'test', DB_DATABASE: name, BANK_NAME: 'Test Bank', BANK_ACCOUNT: '000', BANK_HOLDER: 'TEST' });
  const admin = new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USERNAME || 'postgres', password: process.env.DB_PASSWORD, database: 'postgres' });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  Logger.overrideLogger(['fatal']);
  ThrottlerGuard.prototype.canActivate = async () => true;
  const { AppModule } = await import('../src/app.module');
  const { configure } = await import('../src/configure');
  const app: INestApplication = configure(await NestFactory.create(AppModule, { logger: false }));
  await app.listen(0, '127.0.0.1');
  const db = app.get(DataSource);
  const base = (await app.getUrl()) + '/api';
  let n = 0;

  return {
    app, db, base,
    async user(role = UserRole.USER, extra: Partial<User> = {}) {
      const { identifiers: [{ id }] } = await db.getRepository(User).insert({ email: `u${++n}@test.local`, fullName: `User ${n}`, role, ...extra });
      const token = app.get(JwtService, { strict: false }).sign({ sub: id });
      const call = async (method: string, path: string, body?: any) => {
        const res = await fetch(base + path, {
          method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, 'user-agent': 'test' },
        });
        const text = await res.text();
        return { status: res.status, body: text && (res.headers.get('content-type') || '').includes('json') ? JSON.parse(text) : text };
      };
      return { id: id as string, call };
    },
    async question(type: QuestionType, extra: Record<string, any> = {}) {
      const rows = await db.query(
        `INSERT INTO questions (code, skill, type, content, "audioUrl", options, "correctAnswer") VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [`Q${++n}`, type.split('_')[0], type, extra.content ?? 'Some text to work with.', extra.audioUrl ?? null,
          extra.options ? JSON.stringify(extra.options) : null, extra.correctAnswer !== undefined ? JSON.stringify(extra.correctAnswer) : null],
      );
      return rows[0].id as string;
    },
  };
}

export async function until<T>(read: () => Promise<T>, ok: (v: T) => boolean): Promise<T> {
  for (let i = 0; i < 100; i++) {
    const v = await read();
    if (ok(v)) return v;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting');
}
