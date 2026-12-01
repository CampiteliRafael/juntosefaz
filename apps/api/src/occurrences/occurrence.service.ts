import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PaymentGatewayService } from '../payments/payment-gateway.service.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RESPONSE_WINDOW_MS = 48 * 60 * 60_000;
const POST_COMPLETION_WINDOW_MS = 7 * 24 * 60 * 60_000;
const ALLOWED_ATTACHMENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export interface UploadedOccurrenceAttachment {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Uint8Array;
}

function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string') {
    throw new BadRequestException(`${field} is invalid.`);
  }
  const normalized = value.trim();
  if (normalized.length < 1 || normalized.length > max) {
    throw new BadRequestException(`${field} is invalid.`);
  }
  return normalized;
}

function parseAttachments(files: UploadedOccurrenceAttachment[]) {
  if (files.length > 3) {
    throw new BadRequestException('A maximum of three attachments is allowed per message.');
  }
  return files.map((file) => {
    if (
      !file ||
      !(file.buffer instanceof Uint8Array) ||
      file.size <= 0 ||
      file.size > 5 * 1024 * 1024 ||
      file.buffer.byteLength !== file.size ||
      !ALLOWED_ATTACHMENT_TYPES.has(file.mimetype)
    ) {
      throw new BadRequestException('Attachment type or size is not allowed.');
    }
    const bytes = file.buffer;
    const isJpeg =
      file.mimetype === 'image/jpeg' &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff;
    const isPng =
      file.mimetype === 'image/png' &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a;
    const isWebp =
      file.mimetype === 'image/webp' &&
      new TextDecoder().decode(bytes.subarray(0, 4)) === 'RIFF' &&
      new TextDecoder().decode(bytes.subarray(8, 12)) === 'WEBP';
    const isPdf =
      file.mimetype === 'application/pdf' &&
      new TextDecoder().decode(bytes.subarray(0, 5)) === '%PDF-';
    if (!isJpeg && !isPng && !isWebp && !isPdf) {
      throw new BadRequestException('Attachment content does not match its file type.');
    }
    const originalName = file.originalname
      .split(/[\\/]/)
      .pop()
      ?.replace(/[^\p{L}\p{N}._ -]/gu, '_')
      .trim()
      .slice(0, 255);
    if (!originalName) {
      throw new BadRequestException('Attachment filename is invalid.');
    }
    const content = new Uint8Array(bytes.byteLength);
    content.set(bytes);
    return {
      originalName,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      content,
    };
  });
}

@Injectable()
export class OccurrenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGatewayService,
  ) {}

  async open(
    actorId: string,
    contractId: string,
    input: { reason: unknown; description: unknown },
    now = new Date(),
  ) {
    this.assertUuid(contractId, 'contract');
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      (actor.role !== 'CLIENT' && actor.role !== 'PROVIDER')
    ) {
      throw new ForbiddenException('Only active contract participants can open an occurrence.');
    }
    const reason = requiredText(input.reason, 'Occurrence reason', 160);
    const description = requiredText(input.description, 'Occurrence description', 5_000);

    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "contracts"
        WHERE "id" = ${contractId}::uuid
        FOR UPDATE
      `;
      const contract = await transaction.contract.findUnique({
        where: { id: contractId },
        select: {
          id: true,
          clientId: true,
          providerId: true,
          status: true,
          completedAt: true,
        },
      });
      if (
        !contract ||
        (contract.clientId !== actorId && contract.providerId !== actorId)
      ) {
        throw new NotFoundException('Contract not found.');
      }
      const activeObligation = [
        'AWAITING_INITIAL_PAYMENT',
        'IN_PROGRESS',
        'AWAITING_FINAL_PAYMENT',
      ].includes(contract.status);
      const withinPostCompletionWindow =
        (contract.status === 'PAID' || contract.status === 'COMPLETED') &&
        contract.completedAt !== null &&
        now.getTime() <=
          contract.completedAt.getTime() + POST_COMPLETION_WINDOW_MS;
      if (!activeObligation && !withinPostCompletionWindow) {
        throw new ConflictException('The occurrence opening period has ended.');
      }

      const counterpartyId =
        actorId === contract.clientId ? contract.providerId : contract.clientId;
      const occurrence = await transaction.occurrence.create({
        data: {
          contractId,
          openedById: actorId,
          counterpartyId,
          reason,
          description,
          status: 'OPEN',
          responseDueAt: new Date(now.getTime() + RESPONSE_WINDOW_MS),
        },
        select: {
          id: true,
          contractId: true,
          openedById: true,
          counterpartyId: true,
          reason: true,
          description: true,
          status: true,
          responseDueAt: true,
          createdAt: true,
        },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId: occurrence.id,
          actorId,
          action: 'OPENED',
          reason,
        },
      });
      return occurrence;
    });
  }

  async listMine(actorId: string) {
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      (actor.role !== 'CLIENT' && actor.role !== 'PROVIDER')
    ) {
      throw new ForbiddenException('Marketplace access denied.');
    }
    return this.prisma.occurrence.findMany({
      where: {
        OR: [{ openedById: actorId }, { counterpartyId: actorId }],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
      include: {
        messages: {
          where: { hiddenAt: null },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            authorId: true,
            body: true,
            createdAt: true,
            hiddenAt: true,
            moderationReason: true,
            attachments: {
              select: {
                id: true,
                originalName: true,
                mimeType: true,
                sizeBytes: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
  }

  async listAdmin(actorId: string, status?: string) {
    await this.requireAdmin(actorId);
    const allowedStatuses = new Set([
      'OPEN',
      'UNDER_REVIEW',
      'DECIDED',
      'UNDER_REVISION',
      'CLOSED',
    ]);
    if (status !== undefined && !allowedStatuses.has(status)) {
      throw new BadRequestException('Invalid occurrence status filter.');
    }
    return this.prisma.occurrence.findMany({
      where: status ? { status: status as never } : {},
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 100,
      include: {
        contract: {
          select: {
            id: true,
            status: true,
            client: { select: { id: true, fullName: true } },
            provider: { select: { id: true, fullName: true } },
          },
        },
        assignedAdmin: { select: { id: true, fullName: true } },
      },
    });
  }

  async findOne(actorId: string, occurrenceId: string) {
    this.assertUuid(occurrenceId, 'occurrence');
    const occurrence = await this.prisma.occurrence.findUnique({
      where: { id: occurrenceId },
      include: {
        contract: {
          select: {
            id: true,
            clientId: true,
            providerId: true,
            status: true,
            completedAt: true,
          },
        },
        assignedAdmin: { select: { id: true, fullName: true } },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            attachments: {
              select: {
                id: true,
                originalName: true,
                mimeType: true,
                sizeBytes: true,
                createdAt: true,
              },
            },
          },
        },
        auditEvents: { orderBy: { createdAt: 'asc' } },
        assignments: { orderBy: { createdAt: 'asc' } },
        conflicts: { orderBy: { createdAt: 'asc' } },
        refund: true,
      },
    });
    if (!occurrence) throw new NotFoundException('Occurrence not found.');
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    const participant =
      occurrence.contract.clientId === actorId ||
      occurrence.contract.providerId === actorId;
    const administrator =
      actor?.status === 'ACTIVE' &&
      (actor.role === 'ADMIN' || actor.role === 'SUPER_ADMIN');
    if (!participant && !administrator) {
      throw new NotFoundException('Occurrence not found.');
    }
    return {
      ...occurrence,
      messages: occurrence.messages.filter(
        (message) => !message.hiddenAt || administrator,
      ),
    };
  }

  async addMessage(
    actorId: string,
    occurrenceId: string,
    body: unknown,
    files: UploadedOccurrenceAttachment[] = [],
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    const messageBody = requiredText(body, 'Message', 5_000);
    const attachments = parseAttachments(files);
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        select: {
          id: true,
          openedById: true,
          counterpartyId: true,
          status: true,
          responseDueAt: true,
          counterpartyRespondedAt: true,
        },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      if (occurrence.status === 'CLOSED') {
        throw new ConflictException('Closed occurrences do not accept new messages.');
      }
      const actor = await transaction.user.findUnique({
        where: { id: actorId },
        select: { role: true, status: true },
      });
      if (!actor || actor.status !== 'ACTIVE') {
        throw new ForbiddenException('Active account required.');
      }
      const participant =
        occurrence.openedById === actorId ||
        occurrence.counterpartyId === actorId;
      const administrator =
        actor.role === 'ADMIN' || actor.role === 'SUPER_ADMIN';
      if (!participant && !administrator) {
        throw new NotFoundException('Occurrence not found.');
      }
      const message = await transaction.occurrenceMessage.create({
        data: {
          occurrenceId,
          authorId: actorId,
          body: messageBody,
          ...(attachments.length > 0
            ? { attachments: { create: attachments.map((file) => ({ ...file, uploadedById: actorId })) } }
            : {}),
        },
        select: {
          id: true,
          occurrenceId: true,
          authorId: true,
          body: true,
          createdAt: true,
          hiddenAt: true,
          moderationReason: true,
          attachments: {
            select: {
              id: true,
              originalName: true,
              mimeType: true,
              sizeBytes: true,
              createdAt: true,
            },
          },
        },
      });
      const isFirstCounterpartyResponse =
        actorId === occurrence.counterpartyId &&
        occurrence.counterpartyRespondedAt === null &&
        now <= occurrence.responseDueAt;
      if (isFirstCounterpartyResponse) {
        await transaction.occurrence.update({
          where: { id: occurrenceId },
          data: {
            counterpartyRespondedAt: now,
            status: 'UNDER_REVIEW',
          },
        });
        await transaction.occurrenceAudit.create({
          data: {
            occurrenceId,
            actorId,
            action: 'RESPONSE_RECEIVED',
            reason: 'Counterparty response received within the response window.',
          },
        });
      }
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'MESSAGE_ADDED',
        },
      });
      return message;
    });
  }

  async markDuplicate(
    actorId: string,
    occurrenceId: string,
    duplicateOfIdValue: unknown,
    reasonValue: unknown,
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    if (typeof duplicateOfIdValue !== 'string') {
      throw new BadRequestException('A related occurrence is required.');
    }
    this.assertUuid(duplicateOfIdValue, 'duplicate occurrence');
    if (occurrenceId === duplicateOfIdValue) {
      throw new BadRequestException('An occurrence cannot be a duplicate of itself.');
    }
    await this.requireAdmin(actorId);
    const reason = requiredText(reasonValue, 'Duplicate assessment reason', 1_000);
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" IN (${occurrenceId}::uuid, ${duplicateOfIdValue}::uuid)
        ORDER BY "id"
        FOR UPDATE
      `;
      const [current, original] = await Promise.all([
        transaction.occurrence.findUnique({
          where: { id: occurrenceId },
          select: { id: true, contractId: true, status: true },
        }),
        transaction.occurrence.findUnique({
          where: { id: duplicateOfIdValue },
          select: { id: true, contractId: true },
        }),
      ]);
      if (!current || !original || current.contractId !== original.contractId) {
        throw new NotFoundException('Related occurrence not found.');
      }
      if (current.status === 'CLOSED') {
        throw new ConflictException('Closed occurrences cannot be marked as duplicates.');
      }
      const updated = await transaction.occurrence.update({
        where: { id: occurrenceId },
        data: {
          status: 'CLOSED',
          closedAt: now,
          duplicateOfId: duplicateOfIdValue,
          duplicateReason: reason,
        },
        select: {
          id: true,
          status: true,
          closedAt: true,
          duplicateOfId: true,
          duplicateReason: true,
        },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'DUPLICATE_LINKED',
          reason,
        },
      });
      return updated;
    });
  }

  async listAvailableAdmins(actorId: string) {
    await this.requireSuperAdmin(actorId);
    return this.prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'SUPER_ADMIN'] },
        status: 'ACTIVE',
      },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      select: { id: true, fullName: true, role: true },
    });
  }

  async assign(
    actorId: string,
    occurrenceId: string,
    newAdminIdValue: unknown,
    reasonValue: unknown,
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    if (typeof newAdminIdValue !== 'string') {
      throw new BadRequestException('A valid administrator is required.');
    }
    this.assertUuid(newAdminIdValue, 'administrator');
    await this.requireSuperAdmin(actorId);
    const reason = requiredText(reasonValue, 'Assignment reason', 1_000);
    const newAdmin = await this.prisma.user.findUnique({
      where: { id: newAdminIdValue },
      select: { id: true, role: true, status: true },
    });
    if (
      !newAdmin ||
      newAdmin.status !== 'ACTIVE' ||
      (newAdmin.role !== 'ADMIN' && newAdmin.role !== 'SUPER_ADMIN')
    ) {
      throw new BadRequestException('The selected administrator is not active.');
    }
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        select: { id: true, assignedAdminId: true, status: true },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      const pendingConflict = await transaction.occurrenceConflict.findFirst({
        where: {
          occurrenceId,
          administratorId: actorId,
          status: 'PENDING',
        },
        select: { id: true },
      });
      if (pendingConflict) {
        throw new ForbiddenException(
          'An administrator with a pending conflict declaration cannot reassign this occurrence.',
        );
      }
      if (occurrence.status === 'CLOSED') {
        throw new ConflictException('Closed occurrences cannot be reassigned.');
      }
      if (occurrence.assignedAdminId === newAdminIdValue) {
        throw new ConflictException('The selected administrator is already assigned.');
      }
      const action = occurrence.assignedAdminId ? 'REASSIGNED' : 'ASSIGNED';
      await transaction.occurrence.update({
        where: { id: occurrenceId },
        data: { assignedAdminId: newAdminIdValue },
      });
      await transaction.occurrenceAssignment.create({
        data: {
          occurrenceId,
          previousAdminId: occurrence.assignedAdminId,
          newAdminId: newAdminIdValue,
          actorId,
          reason,
        },
      });
      await transaction.occurrenceAudit.create({
        data: { occurrenceId, actorId, action, reason },
      });
      return {
        occurrenceId,
        previousAdminId: occurrence.assignedAdminId,
        newAdminId: newAdminIdValue,
      };
    });
  }

  async declareConflict(
    actorId: string,
    occurrenceId: string,
    reasonValue: unknown,
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    await this.requireAdmin(actorId);
    const reason = requiredText(reasonValue, 'Conflict of interest reason', 2_000);
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        select: { id: true, assignedAdminId: true, status: true },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      if (occurrence.status === 'CLOSED') {
        throw new ConflictException('Closed occurrences do not accept conflict declarations.');
      }
      if (occurrence.assignedAdminId !== actorId) {
        throw new ForbiddenException(
          'Only the administrator assigned to this occurrence can declare an impediment.',
        );
      }
      const pending = await transaction.occurrenceConflict.findFirst({
        where: {
          occurrenceId,
          administratorId: actorId,
          status: 'PENDING',
        },
        select: { id: true },
      });
      if (pending) {
        throw new ConflictException('A conflict declaration is already awaiting review.');
      }
      const conflict = await transaction.occurrenceConflict.create({
        data: { occurrenceId, administratorId: actorId, reason },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'CONFLICT_DECLARED',
          reason,
        },
      });
      return conflict;
    });
  }

  async reviewConflict(
    actorId: string,
    occurrenceId: string,
    conflictId: string,
    input: {
      decision: unknown;
      reason: unknown;
      newAdminId?: unknown;
    },
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    this.assertUuid(conflictId, 'conflict');
    await this.requireSuperAdmin(actorId);
    const decision = input.decision;
    if (decision !== 'APPROVE' && decision !== 'REJECT') {
      throw new BadRequestException('Invalid conflict review decision.');
    }
    const reason = requiredText(input.reason, 'Conflict review reason', 2_000);
    let newAdminId: string | null = null;
    if (decision === 'APPROVE') {
      if (typeof input.newAdminId !== 'string') {
        throw new BadRequestException('A replacement administrator is required.');
      }
      this.assertUuid(input.newAdminId, 'administrator');
      newAdminId = input.newAdminId;
    } else if (input.newAdminId !== undefined) {
      throw new BadRequestException(
        'A replacement administrator is only valid when approving the conflict.',
      );
    }
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrence_conflicts"
        WHERE "id" = ${conflictId}::uuid
        FOR UPDATE
      `;
      const actorConflict = await transaction.occurrenceConflict.findFirst({
        where: {
          occurrenceId,
          administratorId: actorId,
          status: 'PENDING',
        },
        select: { id: true },
      });
      if (actorConflict) {
        throw new ForbiddenException(
          'An administrator with a pending conflict declaration cannot review another conflict on this occurrence.',
        );
      }
      const conflict = await transaction.occurrenceConflict.findFirst({
        where: { id: conflictId, occurrenceId },
        select: {
          id: true,
          administratorId: true,
          status: true,
        },
      });
      if (!conflict) throw new NotFoundException('Conflict declaration not found.');
      if (conflict.status !== 'PENDING') {
        throw new ConflictException('The conflict declaration was already reviewed.');
      }
      if (conflict.administratorId === actorId) {
        throw new ForbiddenException('An administrator cannot review their own conflict declaration.');
      }
      if (newAdminId) {
        const replacement = await transaction.user.findUnique({
          where: { id: newAdminId },
          select: { id: true, role: true, status: true },
        });
        if (
          !replacement ||
          replacement.status !== 'ACTIVE' ||
          (replacement.role !== 'ADMIN' && replacement.role !== 'SUPER_ADMIN') ||
          replacement.id === conflict.administratorId
        ) {
          throw new BadRequestException('The replacement administrator is not eligible.');
        }
      }
      const updated = await transaction.occurrenceConflict.update({
        where: { id: conflictId },
        data: {
          status: decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          reviewedById: actorId,
          reviewReason: reason,
          reviewedAt: new Date(),
        },
      });
      if (decision === 'APPROVE' && newAdminId) {
        await transaction.occurrence.update({
          where: { id: occurrenceId },
          data: { assignedAdminId: newAdminId },
        });
        await transaction.occurrenceAssignment.create({
          data: {
            occurrenceId,
            previousAdminId: conflict.administratorId,
            newAdminId,
            actorId,
            reason,
          },
        });
      }
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'CONFLICT_REVIEWED',
          reason,
        },
      });
      return updated;
    });
  }

  async decide(
    actorId: string,
    occurrenceId: string,
    input: {
      result: unknown;
      responsibleParty?: unknown;
      reason: unknown;
    },
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    const admin = await this.requireAdmin(actorId);
    const decision = this.parseDecision(input.result, input.responsibleParty);
    const reason = requiredText(input.reason, 'Decision reason', 5_000);
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        select: {
          id: true,
          status: true,
          responseDueAt: true,
          counterpartyRespondedAt: true,
          assignedAdminId: true,
        },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      if (
        occurrence.status !== 'OPEN' &&
        occurrence.status !== 'UNDER_REVIEW'
      ) {
        throw new ConflictException('This occurrence is not awaiting an initial decision.');
      }
      if (
        occurrence.counterpartyRespondedAt === null &&
        occurrence.responseDueAt > now
      ) {
        throw new ConflictException('The counterparty response window is still open.');
      }
      if (
        occurrence.assignedAdminId &&
        occurrence.assignedAdminId !== actorId &&
        admin.role !== 'SUPER_ADMIN'
      ) {
        throw new ForbiddenException('Only the assigned administrator can decide this occurrence.');
      }
      const pendingConflict = await transaction.occurrenceConflict.findFirst({
        where: {
          occurrenceId,
          administratorId: actorId,
          status: 'PENDING',
        },
        select: { id: true },
      });
      if (pendingConflict) {
        throw new ForbiddenException(
          'An administrator with a pending conflict declaration cannot decide this occurrence.',
        );
      }
      const updated = await transaction.occurrence.update({
        where: { id: occurrenceId },
        data: {
          status: 'DECIDED',
          decisionResult: decision.result,
          decisionResponsibleParty: decision.responsibleParty,
          decisionReason: reason,
          decidedById: actorId,
          decisionPublishedAt: now,
        },
        select: {
          id: true,
          status: true,
          decisionResult: true,
          decisionResponsibleParty: true,
          decisionReason: true,
          decidedById: true,
          decisionPublishedAt: true,
        },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'DECISION_RECORDED',
          reason,
        },
      });
      return updated;
    });
  }

  async requestReview(
    actorId: string,
    occurrenceId: string,
    reasonValue: unknown,
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    const reason = requiredText(reasonValue, 'Review reason', 3_000);
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        include: {
          contract: { select: { clientId: true, providerId: true } },
        },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      if (
        occurrence.contract.clientId !== actorId &&
        occurrence.contract.providerId !== actorId
      ) {
        throw new NotFoundException('Occurrence not found.');
      }
      if (
        occurrence.assignedAdminId &&
        occurrence.assignedAdminId !== actorId &&
        admin.role !== 'SUPER_ADMIN'
      ) {
        throw new ForbiddenException('Only the assigned administrator can close this occurrence.');
      }
      const pendingConflict = await transaction.occurrenceConflict.findFirst({
        where: {
          occurrenceId,
          administratorId: actorId,
          status: 'PENDING',
        },
        select: { id: true },
      });
      if (pendingConflict) {
        throw new ForbiddenException(
          'An administrator with a pending conflict declaration cannot close this occurrence.',
        );
      }
      if (
        occurrence.status !== 'DECIDED' ||
        occurrence.reviewRequestedAt !== null ||
        !occurrence.decisionPublishedAt ||
        now.getTime() >
          occurrence.decisionPublishedAt.getTime() + RESPONSE_WINDOW_MS
      ) {
        throw new ConflictException('The decision is not eligible for review.');
      }
      const updated = await transaction.occurrence.update({
        where: { id: occurrenceId },
        data: {
          status: 'UNDER_REVISION',
          reviewRequestedById: actorId,
          reviewRequestReason: reason,
          reviewRequestedAt: now,
        },
        select: {
          id: true,
          status: true,
          reviewRequestedById: true,
          reviewRequestReason: true,
          reviewRequestedAt: true,
        },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'REVIEW_REQUESTED',
          reason,
        },
      });
      return updated;
    });
  }

  async decideReview(
    actorId: string,
    occurrenceId: string,
    input: {
      result: unknown;
      responsibleParty?: unknown;
      reason: unknown;
    },
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    await this.requireAdmin(actorId);
    const decision = this.parseDecision(input.result, input.responsibleParty);
    const reason = requiredText(input.reason, 'Review decision reason', 5_000);
    const result = await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        select: {
          id: true,
          status: true,
          decidedById: true,
          reviewRequestedAt: true,
          reviewedAt: true,
        },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      if (
        occurrence.status !== 'UNDER_REVISION' ||
        occurrence.reviewRequestedAt === null ||
        occurrence.reviewedAt !== null
      ) {
        throw new ConflictException('This occurrence has no pending review.');
      }
      const pendingConflict = await transaction.occurrenceConflict.findFirst({
        where: {
          occurrenceId,
          administratorId: actorId,
          status: 'PENDING',
        },
        select: { id: true },
      });
      if (pendingConflict) {
        throw new ForbiddenException(
          'An administrator with a pending conflict declaration cannot review this occurrence.',
        );
      }
      if (occurrence.decidedById === actorId) {
        const otherAdmins = await transaction.user.count({
          where: {
            role: { in: ['ADMIN', 'SUPER_ADMIN'] },
            status: 'ACTIVE',
            id: { not: actorId },
          },
        });
        if (otherAdmins > 0) {
          throw new ForbiddenException(
            'The original decision maker cannot review the decision while another administrator is available.',
          );
        }
      }
      const updated = await transaction.occurrence.update({
        where: { id: occurrenceId },
        data: {
          status: 'CLOSED',
          reviewResult: decision.result,
          reviewResponsibleParty: decision.responsibleParty,
          reviewDecisionReason: reason,
          reviewedById: actorId,
          reviewedAt: now,
          closedAt: now,
        },
        select: {
          id: true,
          status: true,
          reviewResult: true,
          reviewResponsibleParty: true,
          reviewDecisionReason: true,
          reviewedById: true,
          reviewedAt: true,
          closedAt: true,
        },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'REVIEW_DECIDED',
          reason,
        },
      });
      const refund =
        decision.result === 'PROCEDENT' &&
        decision.responsibleParty === 'PROVIDER'
          ? await this.createOccurrenceRefund(transaction, occurrenceId, actorId)
          : null;
      return { updated, refund };
    });
    const refund = result.refund
      ? await this.registerGatewayRefund(result.refund.id, actorId)
      : null;
    return { occurrence: result.updated, refund };
  }

  async closeAfterReviewWindow(
    actorId: string,
    occurrenceId: string,
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    const admin = await this.requireAdmin(actorId);
    const result = await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrences"
        WHERE "id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const occurrence = await transaction.occurrence.findUnique({
        where: { id: occurrenceId },
        select: {
          id: true,
          status: true,
          assignedAdminId: true,
          decisionResult: true,
          decisionResponsibleParty: true,
          decisionPublishedAt: true,
          reviewRequestedAt: true,
        },
      });
      if (!occurrence) throw new NotFoundException('Occurrence not found.');
      if (
        occurrence.status !== 'DECIDED' ||
        occurrence.reviewRequestedAt !== null ||
        !occurrence.decisionPublishedAt ||
        now.getTime() <
          occurrence.decisionPublishedAt.getTime() + RESPONSE_WINDOW_MS
      ) {
        throw new ConflictException('The occurrence review window has not elapsed.');
      }
      const updated = await transaction.occurrence.update({
        where: { id: occurrenceId },
        data: { status: 'CLOSED', closedAt: now },
        select: { id: true, status: true, closedAt: true },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'CLOSED',
          reason: 'Review window elapsed without a review request.',
        },
      });
      const refund =
        occurrence.decisionResult === 'PROCEDENT' &&
        occurrence.decisionResponsibleParty === 'PROVIDER'
          ? await this.createOccurrenceRefund(transaction, occurrenceId, actorId)
          : null;
      return { updated, refund };
    });
    const refund = result.refund
      ? await this.registerGatewayRefund(result.refund.id, actorId)
      : null;
    return { occurrence: result.updated, refund };
  }

  async moderateMessage(
    actorId: string,
    occurrenceId: string,
    messageId: string,
    reasonValue: unknown,
    now = new Date(),
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    this.assertUuid(messageId, 'message');
    await this.requireAdmin(actorId);
    const reason = requiredText(reasonValue, 'Moderation reason', 1_000);
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "occurrence_messages"
        WHERE "id" = ${messageId}::uuid
          AND "occurrence_id" = ${occurrenceId}::uuid
        FOR UPDATE
      `;
      const message = await transaction.occurrenceMessage.findFirst({
        where: { id: messageId, occurrenceId },
        select: { id: true, hiddenAt: true },
      });
      if (!message) throw new NotFoundException('Occurrence message not found.');
      if (message.hiddenAt) {
        throw new ConflictException('This message is already restricted.');
      }
      const updated = await transaction.occurrenceMessage.update({
        where: { id: messageId },
        data: {
          hiddenAt: now,
          hiddenByAdminId: actorId,
          moderationReason: reason,
        },
        select: { id: true, hiddenAt: true, moderationReason: true },
      });
      await transaction.occurrenceAudit.create({
        data: {
          occurrenceId,
          actorId,
          action: 'CONTENT_MODERATED',
          reason,
        },
      });
      return updated;
    });
  }

  async getAttachment(
    actorId: string,
    occurrenceId: string,
    attachmentId: string,
  ) {
    this.assertUuid(occurrenceId, 'occurrence');
    this.assertUuid(attachmentId, 'attachment');
    const occurrence = await this.prisma.occurrence.findUnique({
      where: { id: occurrenceId },
      select: {
        contract: { select: { clientId: true, providerId: true } },
        messages: {
          where: { attachments: { some: { id: attachmentId } } },
          select: {
            hiddenAt: true,
            attachments: {
              where: { id: attachmentId },
              select: {
                originalName: true,
                mimeType: true,
                sizeBytes: true,
                content: true,
              },
            },
          },
        },
      },
    });
    if (!occurrence) throw new NotFoundException('Occurrence not found.');
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    const participant =
      occurrence.contract.clientId === actorId ||
      occurrence.contract.providerId === actorId;
    const administrator =
      actor?.status === 'ACTIVE' &&
      (actor.role === 'ADMIN' || actor.role === 'SUPER_ADMIN');
    const message = occurrence.messages[0];
    if (
      (!participant && !administrator) ||
      !message ||
      (message.hiddenAt && !administrator) ||
      message.attachments.length === 0
    ) {
      throw new NotFoundException('Occurrence attachment not found.');
    }
    return message.attachments[0];
  }

  private async requireSuperAdmin(actorId: string) {
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    if (!actor || actor.status !== 'ACTIVE' || actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only active super administrators can perform this action.');
    }
    return actor;
  }

  private async requireAdmin(actorId: string) {
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      (actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN')
    ) {
      throw new ForbiddenException('Only active administrators can manage occurrences.');
    }
    return actor;
  }

  private parseDecision(
    resultValue: unknown,
    responsiblePartyValue: unknown,
  ): {
    result: 'PROCEDENT' | 'PARTIALLY_PROCEDENT' | 'UNFOUNDED' | 'INCONCLUSIVE';
    responsibleParty: 'CLIENT' | 'PROVIDER' | null;
  } {
    const allowedResults = [
      'PROCEDENT',
      'PARTIALLY_PROCEDENT',
      'UNFOUNDED',
      'INCONCLUSIVE',
    ];
    if (typeof resultValue !== 'string' || !allowedResults.includes(resultValue)) {
      throw new BadRequestException('Invalid occurrence decision result.');
    }
    const requiresResponsibleParty =
      resultValue === 'PROCEDENT' || resultValue === 'PARTIALLY_PROCEDENT';
    if (
      requiresResponsibleParty &&
      responsiblePartyValue !== 'CLIENT' &&
      responsiblePartyValue !== 'PROVIDER'
    ) {
      throw new BadRequestException(
        'A responsible party is required for a procedent decision.',
      );
    }
    if (!requiresResponsibleParty && responsiblePartyValue !== undefined && responsiblePartyValue !== null) {
      throw new BadRequestException(
        'A responsible party is not allowed for this decision result.',
      );
    }
    return {
      result: resultValue as 'PROCEDENT' | 'PARTIALLY_PROCEDENT' | 'UNFOUNDED' | 'INCONCLUSIVE',
      responsibleParty: requiresResponsibleParty
        ? (responsiblePartyValue as 'CLIENT' | 'PROVIDER')
        : null,
    };
  }

  private async createOccurrenceRefund(
    transaction: Prisma.TransactionClient,
    occurrenceId: string,
    actorId: string,
  ) {
    const occurrence = await transaction.occurrence.findUnique({
      where: { id: occurrenceId },
      select: {
        contractId: true,
        contract: {
          select: {
            payments: {
              where: { status: 'PAID' },
              select: { amountCents: true },
            },
          },
        },
      },
    }) as {
      contractId: string;
      contract: { payments: Array<{ amountCents: number }> };
    } | null;
    if (!occurrence) throw new NotFoundException('Occurrence not found.');
    const paidAmountCents = occurrence.contract.payments.reduce(
      (total, payment) => total + payment.amountCents,
      0,
    );
    const existingRefunds = await transaction.contractRefund.findMany({
      where: {
        contractId: occurrence.contractId,
        status: { in: ['PENDING', 'PROCESSING', 'REFUNDED'] },
      },
      select: { amountCents: true },
    });
    const alreadyRequestedCents = existingRefunds.reduce(
      (total, refund) => total + refund.amountCents,
      0,
    );
    const remainingAmountCents = Math.max(
      0,
      paidAmountCents - alreadyRequestedCents,
    );
    if (remainingAmountCents === 0) return null;
    const refund = await transaction.contractRefund.create({
      data: {
        contractId: occurrence.contractId,
        occurrenceId,
        requestedById: actorId,
        amountCents: remainingAmountCents,
        reason: 'Full refund requested after a procedent decision against the provider.',
        gatewayReference: `jf-occurrence-refund-${occurrenceId}-${randomUUID()}`,
      },
      select: { id: true },
    });
    await transaction.occurrenceAudit.create({
      data: {
        occurrenceId,
        actorId,
        action: 'REFUND_CREATED',
        reason: 'Full refund request created after final procedent decision against provider.',
      },
    });
    return refund;
  }

  private async registerGatewayRefund(refundId: string, actorId: string) {
    const refund = await this.prisma.contractRefund.findUniqueOrThrow({
      where: { id: refundId },
      select: { id: true, amountCents: true, gatewayReference: true, occurrenceId: true },
    });
    try {
      const response = await this.gateway.createRefund({
        amountCents: refund.amountCents,
        reference: refund.gatewayReference,
      });
      if (response.status !== 'pending') {
        throw new Error('Unexpected initial refund status.');
      }
      return this.prisma.contractRefund.update({
        where: { id: refundId },
        data: {
          status: 'PENDING',
          gatewayRefundId: response.id,
          gatewayStatus: response.status,
          environment: response.environment,
          simulated: response.simulated,
        },
      });
    } catch {
      await this.prisma.contractRefund.update({
        where: { id: refundId },
        data: { status: 'FAILED', gatewayStatus: 'gateway_error' },
      });
      if (refund.occurrenceId) {
        await this.prisma.occurrenceAudit.create({
          data: {
            occurrenceId: refund.occurrenceId,
            actorId,
            action: 'REFUND_FAILED',
            reason: 'The gateway did not create the simulated refund resource.',
          },
        });
      }
      return null;
    }
  }

  private assertUuid(value: string, entity: string) {
    if (!UUID_PATTERN.test(value)) {
      throw new BadRequestException(`Invalid ${entity} identifier.`);
    }
  }
}
