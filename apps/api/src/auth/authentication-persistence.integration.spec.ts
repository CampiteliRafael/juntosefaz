import { randomUUID } from 'node:crypto';
import { config as loadEnv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import 'reflect-metadata';

const envPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../.env',
);
loadEnv({ path: envPath });

const developmentDatabaseUrl = process.env.DATABASE_URL;
const testDatabaseUrl = process.env.DATABASE_URL_TEST;
const testPrefix = `task016-${randomUUID()}`;

describe.skipIf(!testDatabaseUrl)(
  'authentication persistence integration',
  () => {
    let prisma: PrismaService | undefined;
    let originalDatabaseUrl: string | undefined;
    let userId: string | undefined;
    const stateIds: string[] = [];
    const sessionIds: string[] = [];
    const eventIds: string[] = [];
    const alertIds: string[] = [];

    beforeAll(async () => {
      originalDatabaseUrl = process.env.DATABASE_URL;

      if (!testDatabaseUrl || !developmentDatabaseUrl) {
        throw new Error(
          'DATABASE_URL and DATABASE_URL_TEST are required for integration tests.',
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

      process.env.DATABASE_URL = testDatabaseUrl;
      prisma = new PrismaService();
      await prisma.$connect();

      const user = await prisma.user.create({
        data: {
          fullName: 'Authentication Persistence Integration',
          email: `${testPrefix}@example.test`,
          emailNormalized: `${testPrefix}@example.test`,
          passwordHash: '$argon2id$synthetic-integration-hash',
          role: 'CLIENT',
        },
      });
      userId = user.id;
    }, 20_000);

    afterAll(async () => {
      if (prisma) {
        if (alertIds.length > 0) {
          await prisma.securityAlert.deleteMany({
            where: { id: { in: alertIds } },
          });
        }

        if (eventIds.length > 0) {
          await prisma.authAttemptEvent.deleteMany({
            where: { id: { in: eventIds } },
          });
        }

        if (sessionIds.length > 0) {
          await prisma.session.deleteMany({
            where: { id: { in: sessionIds } },
          });
        }

        if (stateIds.length > 0) {
          await prisma.authAttemptState.deleteMany({
            where: { id: { in: stateIds } },
          });
        }

        if (userId) {
          await prisma.user.delete({ where: { id: userId } });
        }

        await prisma.$disconnect();
      }

      if (originalDatabaseUrl) {
        process.env.DATABASE_URL = originalDatabaseUrl;
      } else {
        delete process.env.DATABASE_URL;
      }
    });

    it('persists a session with hashed cookie and CSRF tokens', async () => {
      if (!prisma || !userId) throw new Error('Integration setup did not run.');

      const now = new Date();
      const session = await prisma.session.create({
        data: {
          userId,
          tokenHash: 'a'.repeat(64),
          csrfTokenHash: 'b'.repeat(64),
          lastSeenAt: now,
          idleExpiresAt: new Date(now.getTime() + 30 * 60 * 1000),
          absoluteExpiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        },
      });
      sessionIds.push(session.id);

      expect(session.tokenHash).toBe('a'.repeat(64));
      expect(session.csrfTokenHash).toBe('b'.repeat(64));
      expect(session.revokedAt).toBeNull();
      expect(session.revocationReason).toBeNull();

      await expect(
        prisma.session.create({
          data: {
            userId,
            tokenHash: '1'.repeat(64),
            csrfTokenHash: '2'.repeat(64),
            lastSeenAt: now,
            idleExpiresAt: new Date(now.getTime() + 30 * 60 * 1000),
            absoluteExpiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
            revokedAt: now,
          },
        }),
      ).rejects.toThrow();
    });

    it('rejects a session whose idle expiry exceeds absolute expiry', async () => {
      if (!prisma || !userId) throw new Error('Integration setup did not run.');

      const now = new Date();
      await expect(
        prisma.session.create({
          data: {
            userId,
            tokenHash: 'c'.repeat(64),
            csrfTokenHash: 'd'.repeat(64),
            lastSeenAt: now,
            idleExpiresAt: new Date(now.getTime() + 25 * 60 * 60 * 1000),
            absoluteExpiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          },
        }),
      ).rejects.toThrow();
    });

    it('enforces unique HMAC state and retains event references after state cleanup', async () => {
      if (!prisma) throw new Error('Integration setup did not run.');

      const state = await prisma.authAttemptState.create({
        data: {
          identifierType: 'ACCOUNT',
          identifierVersion: 'v1',
          identifierDigest: 'e'.repeat(64),
        },
      });
      stateIds.push(state.id);

      await expect(
        prisma.authAttemptState.create({
          data: {
            identifierType: 'ACCOUNT',
            identifierVersion: 'v1',
            identifierDigest: 'e'.repeat(64),
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });

      const attemptId = randomUUID();
      const event = await prisma.authAttemptEvent.create({
        data: {
          attemptId,
          stateId: state.id,
          outcome: 'INVALID_CREDENTIALS',
        },
      });
      eventIds.push(event.id);

      await expect(
        prisma.authAttemptEvent.create({
          data: {
            attemptId,
            stateId: state.id,
            outcome: 'INVALID_CREDENTIALS',
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });

      await prisma.authAttemptState.delete({ where: { id: state.id } });
      const retainedEvent = await prisma.authAttemptEvent.findUniqueOrThrow({
        where: { id: event.id },
      });

      expect(retainedEvent.stateId).toBe(state.id);
    });

    it('makes alert creation idempotent for a triggering event and alert type', async () => {
      if (!prisma) throw new Error('Integration setup did not run.');

      const now = new Date();
      const triggerEventId = randomUUID();
      const alert = await prisma.securityAlert.create({
        data: {
          identifierType: 'IP',
          identifierVersion: 'v1',
          identifierDigest: 'f'.repeat(64),
          alertType: 'FAILED_LOGIN_5_IN_5_MINUTES',
          priority: 'STANDARD',
          triggerEventId,
          windowStartedAt: new Date(now.getTime() - 5 * 60 * 1000),
          windowEndedAt: now,
          failedAttemptCount: 5,
          triggeredAt: now,
        },
      });
      alertIds.push(alert.id);

      await expect(
        prisma.securityAlert.create({
          data: {
            identifierType: 'IP',
            identifierVersion: 'v1',
            identifierDigest: 'f'.repeat(64),
            alertType: 'FAILED_LOGIN_5_IN_5_MINUTES',
            priority: 'STANDARD',
            triggerEventId,
            windowStartedAt: new Date(now.getTime() - 5 * 60 * 1000),
            windowEndedAt: now,
            failedAttemptCount: 5,
            triggeredAt: now,
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });

      await expect(
        prisma.securityAlert.create({
          data: {
            identifierType: 'IP',
            identifierVersion: 'v1',
            identifierDigest: '0'.repeat(64),
            alertType: 'FAILED_LOGIN_5_IN_5_MINUTES',
            priority: 'HIGH',
            triggerEventId: randomUUID(),
            windowStartedAt: new Date(now.getTime() - 5 * 60 * 1000),
            windowEndedAt: now,
            failedAttemptCount: 5,
            triggeredAt: now,
          },
        }),
      ).rejects.toThrow();
    });
  },
);
