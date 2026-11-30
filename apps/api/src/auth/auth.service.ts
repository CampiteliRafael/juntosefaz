import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeEmailAddress } from '../users/email-address.js';
import { Argon2AdmissionUnavailableError } from './argon2-admission.service.js';
import { AuthAttemptStateService } from './auth-attempt-state.service.js';
import { AuthIdentifierService } from './auth-identifier.service.js';
import { PasswordHasherService } from './password-hasher.service.js';
import { ProgressiveLoginDelayService } from './progressive-login-delay.service.js';
import { SessionService } from './session.service.js';

export interface LoginInput {
  email: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly identifiers: AuthIdentifierService,
    private readonly attempts: AuthAttemptStateService,
    private readonly sessions: SessionService,
    private readonly loginDelay: ProgressiveLoginDelayService,
  ) {}

  async login(input: LoginInput, clientIp: string, signal?: AbortSignal) {
    if (signal?.aborted) {
      throw new ServiceUnavailableException(
        'Authentication is temporarily unavailable.',
      );
    }

    if (typeof clientIp !== 'string' || clientIp.length === 0) {
      throw new ServiceUnavailableException(
        'Authentication is temporarily unavailable.',
      );
    }

    if (
      !input ||
      typeof input.email !== 'string' ||
      input.email.trim().length === 0 ||
      input.email.length > 320 ||
      typeof input.password !== 'string' ||
      input.password.length === 0 ||
      input.password.length > 1_024
    ) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    let normalizedEmail: string;
    try {
      normalizedEmail = normalizeEmailAddress(input.email).emailNormalized;
    } catch {
      throw new UnauthorizedException('Invalid email or password.');
    }

    try {
      const accountCandidates = this.identifiers.deriveForLookup(
        normalizedEmail,
        'ACCOUNT',
      );
      const ipCandidates = this.identifiers.deriveForLookup(clientIp, 'IP');
      const user = await this.prisma.user.findUnique({
        where: { emailNormalized: normalizedEmail },
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerifiedAt: true,
          role: true,
          status: true,
          passwordHash: true,
        },
      });

      const passwordValid = user
        ? await this.passwordHasher.verify(
            input.password,
            user.passwordHash,
            signal,
          )
        : (await this.passwordHasher.hash(input.password, signal), false);

      if (!user || !passwordValid) {
        const result = await this.attempts.recordInvalidAttempt(
          [
            { identifierType: 'ACCOUNT', candidates: accountCandidates },
            { identifierType: 'IP', candidates: ipCandidates },
          ],
          randomUUID(),
        );
        if (result.delayMs > 0) {
          await this.loginDelay.wait(result.delayMs, signal);
        }
        throw new UnauthorizedException('Invalid email or password.');
      }

      if (signal?.aborted) {
        throw new ServiceUnavailableException(
          'Authentication is temporarily unavailable.',
        );
      }

      if (user.status !== 'ACTIVE') {
        throw new ForbiddenException(
          'Esta conta está temporariamente indisponível. Entre em contato com o suporte.',
        );
      }

      const session = await this.sessions.create(user.id);
      try {
        if (signal?.aborted) {
          throw new ServiceUnavailableException(
            'Authentication is temporarily unavailable.',
          );
        }
        await this.attempts.recordSuccessfulAttempt(
          [
            { identifierType: 'ACCOUNT', candidates: accountCandidates },
            { identifierType: 'IP', candidates: ipCandidates },
          ],
          randomUUID(),
        );
        if (signal?.aborted) {
          throw new ServiceUnavailableException(
            'Authentication is temporarily unavailable.',
          );
        }
      } catch (error) {
        await this.sessions.logout(session.sessionId).catch(() => false);
        throw error;
      }

      return {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          emailVerifiedAt: user.emailVerifiedAt,
          role: user.role,
          status: user.status,
        },
        session,
      };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      if (error instanceof Argon2AdmissionUnavailableError) {
        throw new ServiceUnavailableException(
          'Authentication is temporarily unavailable.',
        );
      }
      throw new ServiceUnavailableException(
        'Authentication is temporarily unavailable.',
      );
    }
  }
}
