import { config } from 'dotenv';
import { afterAll, describe, expect, it } from 'vitest';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaService } from './prisma.service.js';

const envPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../.env',
);

config({ path: envPath });

const testDatabaseUrl = process.env.DATABASE_URL_TEST;

describe('PrismaService diagnostic', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  let prisma: PrismaService;

  afterAll(async () => {
    if (prisma) await prisma.$disconnect();

    if (originalDatabaseUrl) {
      process.env.DATABASE_URL = originalDatabaseUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
  });

  it('connects and executes SELECT 1 using DATABASE_URL_TEST', async () => {
    if (!testDatabaseUrl) {
      throw new Error('DATABASE_URL_TEST não encontrada.');
    }

    process.env.DATABASE_URL = testDatabaseUrl;
    prisma = new PrismaService();

    await prisma.$connect();
    const result = await prisma.$queryRaw`SELECT 1`;

    expect(result).toBeDefined();
    console.log('PrismaService no Vitest: OK');
  });
});
