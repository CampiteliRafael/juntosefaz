import { randomBytes, randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { config as loadEnv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../app.module.js';
import { createAuthSecurityMiddleware } from './auth-security.middleware.js';
import { createClientIpMiddleware } from './client-ip.middleware.js';
import { PrismaService } from '../prisma/prisma.service.js';

const envPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../.env',
);
loadEnv({ path: envPath });

const developmentDatabaseUrl = process.env.DATABASE_URL;
const testDatabaseUrl = process.env.DATABASE_URL_TEST;
const testId = randomUUID();
const email = `auth-http-${testId}@example.test`;
const origin = 'http://localhost:3000';
const hmacVersion = `http-test-${testId.slice(0, 8)}`;

function cookiePair(setCookie: string[], name: string): string {
  const cookie = setCookie.find((value) => value.startsWith(`${name}=`));
  if (!cookie) throw new Error(`Expected ${name} cookie.`);
  return cookie.split(';', 1)[0]!;
}

function cookieValue(cookie: string): string {
  return cookie.slice(cookie.indexOf('=') + 1);
}

describe.skipIf(!testDatabaseUrl)('authentication HTTP integration', () => {
  let app: INestApplication | undefined;
  let baseUrl: string;
  let originalDatabaseUrl: string | undefined;
  const originalHmacEnvironment: Record<string, string | undefined> = {};

  beforeAll(async () => {
    if (!testDatabaseUrl || !developmentDatabaseUrl) {
      throw new Error(
        'DATABASE_URL and DATABASE_URL_TEST are required for HTTP integration tests.',
      );
    }

    const developmentDatabase = new URL(developmentDatabaseUrl);
    const testDatabase = new URL(testDatabaseUrl);
    const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
    const sameHost =
      developmentDatabase.hostname === testDatabase.hostname ||
      (localHosts.has(developmentDatabase.hostname) &&
        localHosts.has(testDatabase.hostname));
    const samePort =
      (developmentDatabase.port || '5432') === (testDatabase.port || '5432');

    if (
      sameHost &&
      samePort &&
      developmentDatabase.pathname === testDatabase.pathname
    ) {
      throw new Error(
        'DATABASE_URL_TEST must point to a database separate from DATABASE_URL.',
      );
    }

    originalDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDatabaseUrl;
    for (const key of [
      'AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION',
      'AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64',
      'AUTH_IDENTIFIER_HMAC_PREVIOUS_VERSION',
      'AUTH_IDENTIFIER_HMAC_PREVIOUS_KEY_BASE64',
    ]) {
      originalHmacEnvironment[key] = process.env[key];
    }
    process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION = hmacVersion;
    process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64 =
      randomBytes(32).toString('base64');
    delete process.env.AUTH_IDENTIFIER_HMAC_PREVIOUS_VERSION;
    delete process.env.AUTH_IDENTIFIER_HMAC_PREVIOUS_KEY_BASE64;

    app = await NestFactory.create(AppModule, { logger: false });
    app.use(createClientIpMiddleware([]));
    app.use(createAuthSecurityMiddleware([origin]));
    app.enableCors({
      origin: [origin],
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
  }, 30_000);

  afterAll(async () => {
    if (app) {
      const prisma = app.get(PrismaService);
      const user = await prisma.user.findUnique({
        where: { emailNormalized: email },
        select: { id: true },
      });
      if (user) {
        await prisma.session.deleteMany({ where: { userId: user.id } });
        await prisma.clientProfile.deleteMany({ where: { userId: user.id } });
        await prisma.user.delete({ where: { id: user.id } });
      }

      const states = await prisma.authAttemptState.findMany({
        where: { identifierVersion: hmacVersion },
        select: { id: true },
      });
      const stateIds = states.map((state) => state.id);
      if (stateIds.length > 0) {
        await prisma.securityAlert.deleteMany({
          where: { identifierVersion: hmacVersion },
        });
        await prisma.authAttemptEvent.deleteMany({
          where: { stateId: { in: stateIds } },
        });
        await prisma.authAttemptState.deleteMany({
          where: { id: { in: stateIds } },
        });
      }
      await app.close();
    }

    for (const [key, value] of Object.entries(originalHmacEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    if (originalDatabaseUrl) {
      process.env.DATABASE_URL = originalDatabaseUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
  });

  it(
    'registers, logs in, reads the session and logs out over HTTP',
    async () => {
      const csrfResponse = await fetch(`${baseUrl}/auth/csrf`);
      expect(csrfResponse.status).toBe(200);
      const csrfPayload = (await csrfResponse.json()) as { csrfToken: string };
      const preAuthCookie = cookiePair(
        csrfResponse.headers.getSetCookie(),
        'juntosefaz_csrf',
      );

      const registrationResponse = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: {
          Origin: origin,
          Cookie: preAuthCookie,
          'X-CSRF-Token': csrfPayload.csrfToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'CLIENT',
          fullName: 'HTTP Integration Client',
          email,
          password: 'synthetic-http-password',
        }),
      });
      expect(registrationResponse.status).toBe(201);
      const registration = (await registrationResponse.json()) as {
        user: { id: string; emailVerifiedAt: string | null };
      };
      expect(registration.user.emailVerifiedAt).toBeNull();

      const loginResponse = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          Origin: origin,
          Cookie: preAuthCookie,
          'X-CSRF-Token': csrfPayload.csrfToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password: 'synthetic-http-password' }),
      });
      expect(loginResponse.status).toBe(200);
      const loginPayload = (await loginResponse.json()) as {
        user: { id: string; emailVerifiedAt: string | null };
      };
      expect(loginPayload.user.id).toBe(registration.user.id);
      expect(loginPayload.user.emailVerifiedAt).toBeNull();

      const setCookies = loginResponse.headers.getSetCookie();
      const sessionCookie = cookiePair(setCookies, 'juntosefaz_session');
      const csrfCookie = cookiePair(setCookies, 'juntosefaz_csrf');
      const sessionSetCookie = setCookies.find((value) =>
        value.startsWith('juntosefaz_session='),
      );
      const csrfSetCookie = setCookies.find((value) =>
        value.startsWith('juntosefaz_csrf='),
      );
      expect(sessionSetCookie).toContain('HttpOnly');
      expect(sessionSetCookie).toContain('SameSite=Lax');
      expect(sessionSetCookie).toContain('Path=/');
      expect(sessionSetCookie).not.toContain('Domain=');
      expect(csrfSetCookie).not.toContain('HttpOnly');
      expect(csrfSetCookie).toContain('SameSite=Lax');
      expect(csrfSetCookie).toContain('Path=/');
      expect(csrfSetCookie).not.toContain('Domain=');

      const authenticatedCookie = `${sessionCookie}; ${csrfCookie}`;
      const csrfRefreshResponse = await fetch(`${baseUrl}/auth/csrf`, {
        headers: { Cookie: authenticatedCookie },
      });
      expect(csrfRefreshResponse.status).toBe(200);
      const refreshedCsrf = (await csrfRefreshResponse.json()) as {
        csrfToken: string;
      };
      expect(refreshedCsrf.csrfToken).toBe(cookieValue(csrfCookie));
      expect(
        cookiePair(
          csrfRefreshResponse.headers.getSetCookie(),
          'juntosefaz_session',
        ),
      ).toBe(sessionCookie);

      const secondLoginResponse = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          Origin: origin,
          Cookie: authenticatedCookie,
          'X-CSRF-Token': cookieValue(csrfCookie),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password: 'synthetic-http-password' }),
      });
      expect(secondLoginResponse.status).toBe(200);
      const secondSessionCookie = cookiePair(
        secondLoginResponse.headers.getSetCookie(),
        'juntosefaz_session',
      );

      const meResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Cookie: authenticatedCookie },
      });
      expect(meResponse.status).toBe(200);
      const mePayload = (await meResponse.json()) as {
        user: { id: string; email: string };
      };
      expect(mePayload.user).toMatchObject({
        id: registration.user.id,
        email,
      });

      const forgedCsrfResponse = await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: {
          Origin: origin,
          Cookie: `${sessionCookie}; juntosefaz_csrf=forged-token`,
          'X-CSRF-Token': 'forged-token',
        },
      });
      expect(forgedCsrfResponse.status).toBe(403);

      const closeOthersResponse = await fetch(
        `${baseUrl}/auth/sessions/close-others`,
        {
          method: 'POST',
          headers: {
            Origin: origin,
            Cookie: authenticatedCookie,
            'X-CSRF-Token': cookieValue(csrfCookie),
          },
        },
      );
      expect(closeOthersResponse.status).toBe(200);
      await expect(closeOthersResponse.json()).resolves.toEqual({
        closedCount: 1,
      });

      const closedSessionResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Cookie: secondSessionCookie },
      });
      expect(closedSessionResponse.status).toBe(401);

      const logoutResponse = await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: {
          Origin: origin,
          Cookie: authenticatedCookie,
          'X-CSRF-Token': cookieValue(csrfCookie),
        },
      });
      expect(logoutResponse.status).toBe(200);
      await expect(logoutResponse.json()).resolves.toEqual({ success: true });

      const afterLogout = await fetch(`${baseUrl}/auth/me`, {
        headers: { Cookie: sessionCookie },
      });
      expect(afterLogout.status).toBe(401);
    },
  );

  it(
    'rejects state-changing requests without an allowed Origin and CSRF token',
    async () => {
      const response = await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: {
          Origin: 'https://attacker.example',
          'Content-Type': 'application/json',
        },
      });
      expect(response.status).toBe(403);

      const mismatchedCsrfResponse = await fetch(
        `${baseUrl}/auth/logout`,
        {
          method: 'POST',
          headers: {
            Origin: origin,
            Cookie: 'juntosefaz_csrf=cookie-value',
            'X-CSRF-Token': 'different-header-value',
          },
        },
      );
      expect(mismatchedCsrfResponse.status).toBe(403);
    },
  );
});
