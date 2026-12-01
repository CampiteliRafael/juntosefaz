import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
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
import { ContractCancellationService } from './contract-cancellation.service.js';

const SESSION_COOKIE_NAME = 'juntosefaz_session';

function readCookie(request: IncomingMessage, name: string): string | null {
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

@Controller()
export class ContractCancellationController {
  constructor(
    private readonly sessions: SessionService,
    private readonly cancellations: ContractCancellationService,
  ) {}

  @Post('contracts/:contractId/cancellations')
  @HttpCode(HttpStatus.CREATED)
  async requestCancellation(
    @Param('contractId') contractId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.cancellations.requestCancellation(session.userId, contractId, {
      type: body?.type,
      reason: body?.reason,
      agreedRefundAmountCents: body?.agreedRefundAmountCents,
    });
  }

  @Post('cancellations/:cancellationId/respond')
  @HttpCode(HttpStatus.OK)
  async respondToCancellation(
    @Param('cancellationId') cancellationId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    const decision = body?.decision;
    if (decision !== 'CONFIRM' && decision !== 'REJECT') {
      throw new BadRequestException('Invalid cancellation decision.');
    }
    return this.cancellations.respondToCancellation(
      session.userId,
      cancellationId,
      decision,
    );
  }

  @Post('cancellations/:cancellationId/withdraw')
  @HttpCode(HttpStatus.OK)
  async withdrawCancellation(
    @Param('cancellationId') cancellationId: string,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.cancellations.withdrawCancellation(
      session.userId,
      cancellationId,
    );
  }

  @Get('admin/refunds')
  @Header('Cache-Control', 'no-store')
  async listRefunds(@Req() request: IncomingMessage) {
    const session = await this.requireSession(request);
    return this.cancellations.listRefunds(session.userId);
  }

  @Post('admin/refunds/:refundId/simulate-confirmation')
  @HttpCode(HttpStatus.OK)
  async simulateRefundConfirmation(
    @Param('refundId') refundId: string,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.cancellations.simulateRefund(
      session.userId,
      refundId,
      'refund',
    );
  }

  @Post('admin/refunds/:refundId/simulate-decline')
  @HttpCode(HttpStatus.OK)
  async simulateRefundDecline(
    @Param('refundId') refundId: string,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.cancellations.simulateRefund(
      session.userId,
      refundId,
      'decline',
    );
  }

  private async requireSession(request: IncomingMessage, requireCsrf = false) {
    const cookie = readCookie(request, SESSION_COOKIE_NAME);
    if (!cookie) throw new UnauthorizedException('Authentication required.');
    const session = await this.sessions.validateAndTouch(cookie);
    if (!session) throw new UnauthorizedException('Authentication required.');
    if (requireCsrf) {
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
    }
    return session;
  }
}
