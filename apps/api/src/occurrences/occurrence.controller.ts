import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { IncomingMessage } from 'node:http';
import { CSRF_COOKIE_NAME } from '../auth/auth-security.middleware.js';
import { SessionService } from '../auth/session.service.js';
import {
  OccurrenceService,
  type UploadedOccurrenceAttachment,
} from './occurrence.service.js';

const SESSION_COOKIE_NAME = 'juntosefaz_session';

interface BinaryResponse {
  setHeader(name: string, value: string | number): void;
}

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
export class OccurrenceController {
  constructor(
    private readonly sessions: SessionService,
    private readonly occurrences: OccurrenceService,
  ) {}

  @Post('contracts/:contractId/occurrences')
  @HttpCode(HttpStatus.CREATED)
  async open(
    @Param('contractId') contractId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.open(session.userId, contractId, {
      reason: body?.reason,
      description: body?.description,
    });
  }

  @Get('occurrences/mine')
  @Header('Cache-Control', 'no-store')
  async listMine(@Req() request: IncomingMessage) {
    const session = await this.requireSession(request);
    return this.occurrences.listMine(session.userId);
  }

  @Get('admin/occurrences')
  @Header('Cache-Control', 'no-store')
  async listAdmin(
    @Query('status') status: string | undefined,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request);
    return this.occurrences.listAdmin(session.userId, status);
  }

  @Get('admin/occurrence-assignees')
  @Header('Cache-Control', 'no-store')
  async listAvailableAdmins(@Req() request: IncomingMessage) {
    const session = await this.requireSession(request);
    return this.occurrences.listAvailableAdmins(session.userId);
  }

  @Post('admin/occurrences/:occurrenceId/duplicate')
  @HttpCode(HttpStatus.OK)
  async markDuplicate(
    @Param('occurrenceId') occurrenceId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.markDuplicate(
      session.userId,
      occurrenceId,
      body?.duplicateOfId,
      body?.reason,
    );
  }

  @Post('admin/occurrences/:occurrenceId/assign')
  @HttpCode(HttpStatus.OK)
  async assign(
    @Param('occurrenceId') occurrenceId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.assign(
      session.userId,
      occurrenceId,
      body?.newAdminId,
      body?.reason,
    );
  }

  @Post('admin/occurrences/:occurrenceId/conflicts')
  @HttpCode(HttpStatus.CREATED)
  async declareConflict(
    @Param('occurrenceId') occurrenceId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.declareConflict(
      session.userId,
      occurrenceId,
      body?.reason,
    );
  }

  @Post('admin/occurrences/:occurrenceId/conflicts/:conflictId/review')
  @HttpCode(HttpStatus.OK)
  async reviewConflict(
    @Param('occurrenceId') occurrenceId: string,
    @Param('conflictId') conflictId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.reviewConflict(
      session.userId,
      occurrenceId,
      conflictId,
      {
        decision: body?.decision,
        reason: body?.reason,
        newAdminId: body?.newAdminId,
      },
    );
  }

  @Get('occurrences/:occurrenceId')
  @Header('Cache-Control', 'private, no-store')
  async findOne(
    @Param('occurrenceId') occurrenceId: string,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request);
    return this.occurrences.findOne(session.userId, occurrenceId);
  }

  @Post('occurrences/:occurrenceId/messages')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'attachments', maxCount: 3 }], {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 3,
        fields: 2,
        fieldSize: 20_000,
      },
    }),
  )
  async addMessage(
    @Param('occurrenceId') occurrenceId: string,
    @Body('body') body: string,
    @UploadedFiles()
    files: { attachments?: UploadedOccurrenceAttachment[] } | undefined,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.addMessage(
      session.userId,
      occurrenceId,
      body,
      files?.attachments ?? [],
    );
  }

  @Get('occurrences/:occurrenceId/attachments/:attachmentId')
  @Header('Cache-Control', 'private, no-store')
  async downloadAttachment(
    @Param('occurrenceId') occurrenceId: string,
    @Param('attachmentId') attachmentId: string,
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: BinaryResponse,
  ) {
    const session = await this.requireSession(request);
    const attachment = await this.occurrences.getAttachment(
      session.userId,
      occurrenceId,
      attachmentId,
    );
    const filename = attachment.originalName.replace(/["\\]/g, '_');
    const asciiFilename = filename.replace(/[^\x20-\x7e]/g, '_');
    response.setHeader('Content-Type', attachment.mimeType);
    response.setHeader('Content-Length', attachment.sizeBytes);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return Buffer.from(attachment.content);
  }

  @Post('admin/occurrences/:occurrenceId/decision')
  @HttpCode(HttpStatus.OK)
  async decide(
    @Param('occurrenceId') occurrenceId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.decide(
      session.userId,
      occurrenceId,
      {
        result: body?.result,
        responsibleParty: body?.responsibleParty,
        reason: body?.reason,
      },
    );
  }

  @Post('occurrences/:occurrenceId/review')
  @HttpCode(HttpStatus.OK)
  async requestReview(
    @Param('occurrenceId') occurrenceId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.requestReview(
      session.userId,
      occurrenceId,
      body?.reason,
    );
  }

  @Post('admin/occurrences/:occurrenceId/review-decision')
  @HttpCode(HttpStatus.OK)
  async decideReview(
    @Param('occurrenceId') occurrenceId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.decideReview(
      session.userId,
      occurrenceId,
      {
        result: body?.result,
        responsibleParty: body?.responsibleParty,
        reason: body?.reason,
      },
    );
  }

  @Post('admin/occurrences/:occurrenceId/close')
  @HttpCode(HttpStatus.OK)
  async closeAfterReviewWindow(
    @Param('occurrenceId') occurrenceId: string,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.closeAfterReviewWindow(
      session.userId,
      occurrenceId,
    );
  }

  @Post('admin/occurrences/:occurrenceId/messages/:messageId/moderate')
  @HttpCode(HttpStatus.OK)
  async moderateMessage(
    @Param('occurrenceId') occurrenceId: string,
    @Param('messageId') messageId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: IncomingMessage,
  ) {
    const session = await this.requireSession(request, true);
    return this.occurrences.moderateMessage(
      session.userId,
      occurrenceId,
      messageId,
      body?.reason,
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
