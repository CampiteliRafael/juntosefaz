import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import type { AddressInfo } from 'node:net';
import { config as loadEnv } from 'dotenv';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppModule } from '../app.module.js';

const envPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../.env',
);
loadEnv({ path: envPath });

const developmentDatabaseUrl = process.env.DATABASE_URL;
const testDatabaseUrl = process.env.DATABASE_URL_TEST;

describe.skipIf(!testDatabaseUrl)('Database health integration', () => {
  let app: INestApplication | undefined;
  let originalDatabaseUrl: string | undefined;
  let baseUrl: string;

  beforeAll(async () => {
    if (!testDatabaseUrl || !developmentDatabaseUrl) {
      throw new Error(
        'DATABASE_URL and DATABASE_URL_TEST are required for the integration test.',
      );
    }

    const developmentDatabase = new URL(developmentDatabaseUrl);
    const testDatabase = new URL(testDatabaseUrl);

    if (
      developmentDatabase.host === testDatabase.host &&
      developmentDatabase.pathname === testDatabase.pathname
    ) {
      throw new Error(
        'DATABASE_URL_TEST must point to a database separate from DATABASE_URL.',
      );
    }

    originalDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDatabaseUrl;

    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');

    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  }, 20_000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }

    if (originalDatabaseUrl) {
      process.env.DATABASE_URL = originalDatabaseUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
  });

  it('executes a real Prisma query through the HTTP endpoint', async () => {
    const response = await fetch(`${baseUrl}/api/v1/health/database`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      service: 'juntosefaz-api',
      status: 'ok',
      database: 'ok',
    });
  });
});
