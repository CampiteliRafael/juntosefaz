import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { CSRF_COOKIE_NAME } from '../auth/auth-security.middleware.js';
import { SessionService } from '../auth/session.service.js';
import { AccountStatusService } from './account-status.service.js';

const SESSION_COOKIE_NAME = 'juntosefaz_session';
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type AccountActionRequest = IncomingMessage;

function readCookie(request: AccountActionRequest, name: string): string | null {
  const raw = request.headers.cookie;
  if (!raw) return null;
  const header = Array.isArray(raw) ? raw.join(';') : raw;
  let value: string | null = null;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    if (value !== null) return null;
    value = part.slice(separator + 1).trim();
  }
  return value;
}

@Controller('admin/accounts')
export class AccountAdminController {
  constructor(
    private readonly sessions: SessionService,
    private readonly accountStatus: AccountStatusService,
  ) {}

  @Post(':userId/block')
  @HttpCode(HttpStatus.OK)
  async block(
    @Param('userId') userId: string,
    @Body() body: { reason?: unknown },
    @Req() request: AccountActionRequest,
  ) {
    return this.execute('ADMIN_BLOCK', userId, body, request);
  }

  @Post(':userId/unblock')
  @HttpCode(HttpStatus.OK)
  async unblock(
    @Param('userId') userId: string,
    @Body() body: { reason?: unknown },
    @Req() request: AccountActionRequest,
  ) {
    return this.execute('ADMIN_UNBLOCK', userId, body, request);
  }

  private async execute(
    action: 'ADMIN_BLOCK' | 'ADMIN_UNBLOCK',
    userId: string,
    body: { reason?: unknown },
    request: AccountActionRequest,
  ) {
    if (!UUID_PATTERN.test(userId)) {
      throw new BadRequestException('Invalid account identifier.');
    }
    if (
      typeof body?.reason !== 'string' ||
      body.reason.trim().length === 0 ||
      body.reason.trim().length > 1_000
    ) {
      throw new BadRequestException('A reason of up to 1000 characters is required.');
    }

    const sessionCookie = readCookie(request, SESSION_COOKIE_NAME);
    if (!sessionCookie) {
      throw new UnauthorizedException('Authentication required.');
    }
    const session = await this.sessions.validateAndTouch(sessionCookie);
    if (!session) throw new UnauthorizedException('Authentication required.');

    const csrfCookie = readCookie(request, CSRF_COOKIE_NAME);
    const header = request.headers['x-csrf-token'];
    const csrfHeader = typeof header === 'string' ? header : undefined;
    if (
      !csrfCookie ||
      !csrfHeader ||
      csrfCookie !== csrfHeader ||
      !(await this.sessions.verifyCsrfToken(session.id, csrfHeader))
    ) {
      throw new ForbiddenException('CSRF validation failed.');
    }

    return action === 'ADMIN_BLOCK'
      ? this.accountStatus.block(
          session.userId,
          userId,
          body.reason,
        )
      : this.accountStatus.unblock(
          session.userId,
          userId,
          body.reason,
        );
  }
}
