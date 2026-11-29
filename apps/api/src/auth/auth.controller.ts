import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { CSRF_COOKIE_NAME } from './auth-security.middleware.js';
import { SessionService } from './session.service.js';

const SESSION_COOKIE_NAME = 'juntosefaz_session';

type AuthRequest = IncomingMessage & {
  clientIp?: string;
  protocol?: string;
};

type AuthResponse = ServerResponse & {
  cookie(
    name: string,
    value: string,
    options: {
      httpOnly: boolean;
      secure: boolean;
      sameSite: 'lax';
      path: string;
      maxAge?: number;
    },
  ): void;
  clearCookie(
    name: string,
    options: { httpOnly: boolean; secure: boolean; sameSite: 'lax'; path: string },
  ): void;
};

function readCookie(request: AuthRequest, name: string): string | null {
  const rawHeader = request.headers.cookie;
  if (!rawHeader) return null;
  const header = Array.isArray(rawHeader)
    ? rawHeader.join(';')
    : rawHeader;
  for (const item of header.split(';')) {
    const separator = item.indexOf('=');
    if (separator >= 0 && item.slice(0, separator).trim() === name) {
      return item.slice(separator + 1).trim();
    }
  }
  return null;
}

function cookieOptions(request: AuthRequest, httpOnly: boolean) {
  return {
    httpOnly,
    secure: process.env.NODE_ENV === 'production' || request.protocol === 'https',
    sameSite: 'lax' as const,
    path: '/',
  };
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('csrf')
  async issueCsrfToken(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: AuthResponse,
  ) {
    const sessionCookie = readCookie(request, SESSION_COOKIE_NAME);
    const activeSession = sessionCookie
      ? await this.sessions.validateAndTouch(sessionCookie)
      : null;
    const existingCsrfToken = readCookie(request, CSRF_COOKIE_NAME);
    const csrfToken = activeSession
      ? existingCsrfToken &&
        (await this.sessions.verifyCsrfToken(
          activeSession.id,
          existingCsrfToken,
        ))
        ? existingCsrfToken
        : await this.sessions.rotateCsrfToken(activeSession.id)
      : existingCsrfToken ?? randomBytes(32).toString('base64url');

    response.cookie(CSRF_COOKIE_NAME, csrfToken, {
      ...cookieOptions(request, false),
      maxAge: 24 * 60 * 60_000,
    });
    return { csrfToken };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: { email?: unknown; password?: unknown },
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: AuthResponse,
  ) {
    const abortController = new AbortController();
    const onClose = () => {
      if (!response.writableEnded) abortController.abort();
    };
    response.once('close', onClose);
    try {
      const result = await this.auth.login(
        { email: body?.email as string, password: body?.password as string },
        request.clientIp ?? '',
        abortController.signal,
      );
      response.cookie(SESSION_COOKIE_NAME, result.session.cookieValue, {
        ...cookieOptions(request, true),
        maxAge: result.session.idleExpiresAt.getTime() - Date.now(),
      });
      response.cookie(CSRF_COOKIE_NAME, result.session.csrfToken, {
        ...cookieOptions(request, false),
        maxAge: 24 * 60 * 60_000,
      });
      return { user: result.user };
    } finally {
      response.removeListener('close', onClose);
    }
  }

  @Get('me')
  async currentUser(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: AuthResponse,
  ) {
    const sessionCookie = readCookie(request, SESSION_COOKIE_NAME);
    if (!sessionCookie) throw new UnauthorizedException('Authentication required.');
    const session = await this.sessions.validateAndTouch(sessionCookie);
    if (!session) throw new UnauthorizedException('Authentication required.');

    const user = await this.prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        emailVerifiedAt: true,
        role: true,
      },
    });
    if (!user) throw new UnauthorizedException('Authentication required.');

    response.cookie(SESSION_COOKIE_NAME, sessionCookie, {
      ...cookieOptions(request, true),
      maxAge: Math.max(0, session.idleExpiresAt.getTime() - Date.now()),
    });
    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: AuthResponse) {
    const session = await this.requireSession(request);
    const csrfToken = request.headers['x-csrf-token'];
    const token = Array.isArray(csrfToken) ? csrfToken[0] : csrfToken;
    if (!token || !(await this.sessions.verifyCsrfToken(session.id, token))) {
      throw new ForbiddenException('CSRF validation failed.');
    }
    await this.sessions.logout(session.id);
    this.clearCookies(request, response);
    return { success: true };
  }

  @Post('sessions/close-others')
  @HttpCode(HttpStatus.OK)
  async closeOtherSessions(@Req() request: AuthRequest) {
    const session = await this.requireSession(request);
    const csrfToken = request.headers['x-csrf-token'];
    const token = Array.isArray(csrfToken) ? csrfToken[0] : csrfToken;
    if (!token || !(await this.sessions.verifyCsrfToken(session.id, token))) {
      throw new ForbiddenException('CSRF validation failed.');
    }
    const closedCount = await this.sessions.closeOtherSessions(
      session.userId,
      session.id,
    );
    return { closedCount };
  }

  private async requireSession(request: AuthRequest) {
    const sessionCookie = readCookie(request, SESSION_COOKIE_NAME);
    if (!sessionCookie) throw new UnauthorizedException('Authentication required.');
    const session = await this.sessions.validateAndTouch(sessionCookie);
    if (!session) throw new UnauthorizedException('Authentication required.');
    return session;
  }

  private clearCookies(request: AuthRequest, response: AuthResponse): void {
    response.clearCookie(SESSION_COOKIE_NAME, cookieOptions(request, true));
    response.clearCookie(CSRF_COOKIE_NAME, cookieOptions(request, false));
  }
}
