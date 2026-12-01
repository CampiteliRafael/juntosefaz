import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  PaymentGatewayService,
  type GatewayRefundResponse,
} from '../payments/payment-gateway.service.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CANCELLABLE_STATUSES = [
  'AWAITING_INITIAL_PAYMENT',
  'IN_PROGRESS',
  'AWAITING_FINAL_PAYMENT',
] as const;

type CancellationType =
  | 'CLIENT_WITHDRAWAL'
  | 'PROVIDER_WITHDRAWAL'
  | 'MUTUAL_AGREEMENT';
type CancellationDecision = 'CONFIRM' | 'REJECT';
type RefundAction = 'refund' | 'decline';

@Injectable()
export class ContractCancellationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGatewayService,
  ) {}

  async requestCancellation(
    actorId: string,
    contractId: string,
    input: {
      type: unknown;
      reason: unknown;
      agreedRefundAmountCents?: unknown;
    },
    now = new Date(),
  ) {
    this.assertUuid(contractId, 'contract');
    const actor = await this.requireActiveParticipant(actorId);
    const type = this.parseType(input.type);
    const reason = this.parseReason(input.reason);
    if (
      (type === 'CLIENT_WITHDRAWAL' && actor.role !== 'CLIENT') ||
      (type === 'PROVIDER_WITHDRAWAL' && actor.role !== 'PROVIDER')
    ) {
      throw new ForbiddenException('Cancellation type does not match the account role.');
    }

    const result = await this.prisma.$transaction(async (transaction) => {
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
          payments: {
            where: { status: 'PAID' },
            select: { amountCents: true },
          },
        },
      });
      if (
        !contract ||
        (contract.clientId !== actorId && contract.providerId !== actorId)
      ) {
        throw new NotFoundException('Contract not found.');
      }
      if (
        !CANCELLABLE_STATUSES.includes(
          contract.status as (typeof CANCELLABLE_STATUSES)[number],
        )
      ) {
        throw new ConflictException('This contract cannot be cancelled in its current state.');
      }
      const pending = await transaction.contractCancellation.findFirst({
        where: { contractId, status: 'PENDING' },
        select: { id: true },
      });
      if (pending) {
        throw new ConflictException('A cancellation request is already awaiting a response.');
      }

      const paidAmountCents = contract.payments.reduce(
        (total, payment) => total + payment.amountCents,
        0,
      );
      const counterpartyId =
        actorId === contract.clientId ? contract.providerId : contract.clientId;
      let refundAmountCents = 0;
      if (type === 'PROVIDER_WITHDRAWAL') {
        refundAmountCents = paidAmountCents;
      } else if (type === 'MUTUAL_AGREEMENT') {
        refundAmountCents = this.parseRefundAmount(
          input.agreedRefundAmountCents,
          paidAmountCents,
        );
      } else if (input.agreedRefundAmountCents !== undefined) {
        throw new BadRequestException(
          'A refund amount can only be provided for a mutual agreement.',
        );
      }

      const mutual = type === 'MUTUAL_AGREEMENT';
      const cancellation = await transaction.contractCancellation.create({
        data: {
          contractId,
          requestedById: actorId,
          counterpartyId,
          type,
          status: mutual ? 'PENDING' : 'CONFIRMED',
          reason,
          agreedRefundAmountCents: mutual ? refundAmountCents : null,
          ...(mutual ? {} : { respondedAt: now }),
        },
      });

      let refund = null;
      if (!mutual) {
        await transaction.contract.update({
          where: { id: contractId },
          data: { status: 'CANCELLED' },
        });
        if (refundAmountCents > 0) {
          refund = await transaction.contractRefund.create({
            data: {
              contractId,
              cancellationId: cancellation.id,
              requestedById: actorId,
              amountCents: refundAmountCents,
              reason: this.refundReason(type),
              gatewayReference: `jf-refund-${contractId}-${randomUUID()}`,
            },
          });
        }
      }
      return { cancellation, refund };
    });

    const refund = result.refund
      ? await this.registerGatewayRefund(result.refund.id, now)
      : null;
    return { cancellation: result.cancellation, refund };
  }

  async respondToCancellation(
    actorId: string,
    cancellationId: string,
    decision: CancellationDecision,
    now = new Date(),
  ) {
    this.assertUuid(cancellationId, 'cancellation');
    if (decision !== 'CONFIRM' && decision !== 'REJECT') {
      throw new BadRequestException('Invalid cancellation decision.');
    }
    await this.requireActiveParticipant(actorId);

    const result = await this.prisma.$transaction(async (transaction) => {
      const current = await transaction.contractCancellation.findUnique({
        where: { id: cancellationId },
        select: {
          id: true,
          contractId: true,
          requestedById: true,
          counterpartyId: true,
          type: true,
          status: true,
          agreedRefundAmountCents: true,
        },
      });
      if (!current || current.counterpartyId !== actorId) {
        throw new NotFoundException('Cancellation request not found.');
      }
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "contracts"
        WHERE "id" = ${current.contractId}::uuid
        FOR UPDATE
      `;
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "contract_cancellations"
        WHERE "id" = ${cancellationId}::uuid
        FOR UPDATE
      `;
      const cancellation = await transaction.contractCancellation.findUnique({
        where: { id: cancellationId },
        select: {
          id: true,
          contractId: true,
          requestedById: true,
          counterpartyId: true,
          status: true,
          agreedRefundAmountCents: true,
        },
      });
      if (!cancellation || cancellation.status !== 'PENDING') {
        throw new ConflictException('This cancellation request is no longer pending.');
      }
      const contract = await transaction.contract.findUnique({
        where: { id: current.contractId },
        select: {
          id: true,
          status: true,
          payments: {
            where: { status: 'PAID' },
            select: { amountCents: true },
          },
        },
      });
      if (
        !contract ||
        !CANCELLABLE_STATUSES.includes(
          contract.status as (typeof CANCELLABLE_STATUSES)[number],
        )
      ) {
        throw new ConflictException('The contract can no longer be cancelled.');
      }

      const updated = await transaction.contractCancellation.update({
        where: { id: cancellationId },
        data: {
          status: decision === 'CONFIRM' ? 'CONFIRMED' : 'REJECTED',
          respondedAt: now,
        },
      });
      if (decision === 'REJECT') {
        return { cancellation: updated, refund: null };
      }

      const paidAmountCents = contract.payments.reduce(
        (total, payment) => total + payment.amountCents,
        0,
      );
      const refundAmountCents = cancellation.agreedRefundAmountCents ?? 0;
      if (refundAmountCents > paidAmountCents) {
        throw new ConflictException(
          'The agreed refund exceeds the amount already paid.',
        );
      }
      await transaction.contract.update({
        where: { id: contract.id },
        data: { status: 'CANCELLED' },
      });
      const refund =
        refundAmountCents > 0
          ? await transaction.contractRefund.create({
              data: {
                contractId: contract.id,
                cancellationId,
                requestedById: cancellation.requestedById,
                amountCents: refundAmountCents,
                reason: 'Refund agreed by both contract participants.',
                gatewayReference: `jf-refund-${contract.id}-${randomUUID()}`,
              },
            })
          : null;
      return { cancellation: updated, refund };
    });

    const refund = result.refund
      ? await this.registerGatewayRefund(result.refund.id, now)
      : null;
    return { cancellation: result.cancellation, refund };
  }

  async withdrawCancellation(actorId: string, cancellationId: string, now = new Date()) {
    this.assertUuid(cancellationId, 'cancellation');
    await this.requireActiveParticipant(actorId);
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.contractCancellation.findUnique({
        where: { id: cancellationId },
        select: { id: true, requestedById: true, status: true },
      });
      if (!current || current.requestedById !== actorId) {
        throw new NotFoundException('Cancellation request not found.');
      }
      if (current.status !== 'PENDING') {
        throw new ConflictException('Only pending cancellation requests can be withdrawn.');
      }
      const updated = await transaction.contractCancellation.updateMany({
        where: { id: cancellationId, requestedById: actorId, status: 'PENDING' },
        data: { status: 'WITHDRAWN', respondedAt: now },
      });
      if (updated.count !== 1) {
        throw new ConflictException('Cancellation request is no longer pending.');
      }
      return transaction.contractCancellation.findUniqueOrThrow({
        where: { id: cancellationId },
      });
    });
  }

  async listRefunds(actorId: string) {
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      (actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN')
    ) {
      throw new ForbiddenException('Only active administrators can manage refunds.');
    }
    return this.prisma.contractRefund.findMany({
      where: { status: { in: ['PENDING', 'PROCESSING', 'FAILED'] } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 100,
      select: {
        id: true,
        contractId: true,
        amountCents: true,
        reason: true,
        status: true,
        gatewayRefundId: true,
        gatewayStatus: true,
        environment: true,
        simulated: true,
        createdAt: true,
        contract: {
          select: {
            serviceRequest: { select: { title: true } },
            client: { select: { fullName: true } },
            provider: { select: { fullName: true } },
          },
        },
      },
    });
  }

  async simulateRefund(
    actorId: string,
    refundId: string,
    action: RefundAction,
    now = new Date(),
  ) {
    this.assertUuid(refundId, 'refund');
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true, status: true },
    });
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      (actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN')
    ) {
      throw new ForbiddenException('Only active administrators can manage refunds.');
    }
    if (action !== 'refund' && action !== 'decline') {
      throw new BadRequestException('Invalid refund action.');
    }

    const refund = await this.prisma.contractRefund.findUnique({
      where: { id: refundId },
      select: {
        id: true,
        status: true,
        gatewayRefundId: true,
        occurrenceId: true,
      },
    });
    if (!refund) throw new NotFoundException('Refund not found.');
    if (refund.status !== 'PENDING' || !refund.gatewayRefundId) {
      throw new ConflictException('Only pending Staging refunds can be simulated.');
    }
    const claimed = await this.prisma.contractRefund.updateMany({
      where: { id: refundId, status: 'PENDING' },
      data: { status: 'PROCESSING' },
    });
    if (claimed.count !== 1) {
      throw new ConflictException('The refund is already being processed.');
    }

    let response: GatewayRefundResponse;
    try {
      response = await this.gateway.performRefundAction(
        refund.gatewayRefundId,
        action,
      );
    } catch {
      await this.prisma.contractRefund.updateMany({
        where: { id: refundId, status: 'PROCESSING' },
        data: { status: 'PENDING' },
      });
      throw new ServiceUnavailableException(
        'Refund gateway Staging is temporarily unavailable.',
      );
    }

    const confirmed =
      action === 'refund'
        ? response.status === 'refunded' || response.status === 'confirmed'
        : response.status === 'declined' || response.status === 'failed';
    if (!confirmed) {
      await this.prisma.contractRefund.updateMany({
        where: { id: refundId, status: 'PROCESSING' },
        data: { status: 'PENDING' },
      });
      throw new ConflictException(
        'The gateway did not confirm the requested refund simulation.',
      );
    }
    const updated = await this.prisma.contractRefund.update({
      where: { id: refundId },
      data: {
        status: action === 'refund' ? 'REFUNDED' : 'FAILED',
        gatewayStatus: response.status,
        environment: response.environment,
        simulated: response.simulated,
        completedAt: action === 'refund' ? now : null,
      },
      select: {
        id: true,
        contractId: true,
        amountCents: true,
        status: true,
        environment: true,
        simulated: true,
        gatewayStatus: true,
        createdAt: true,
        completedAt: true,
      },
    });
    if (refund.occurrenceId) {
      await this.prisma.occurrenceAudit.create({
        data: {
          occurrenceId: refund.occurrenceId,
          actorId,
          action: action === 'refund' ? 'REFUND_CONFIRMED' : 'REFUND_FAILED',
          reason:
            action === 'refund'
              ? 'Gateway Staging confirmed the simulated refund.'
              : 'Gateway Staging declined the simulated refund.',
        },
      });
    }
    return updated;
  }

  private async registerGatewayRefund(refundId: string, now: Date) {
    const refund = await this.prisma.contractRefund.findUniqueOrThrow({
      where: { id: refundId },
      select: { id: true, amountCents: true, gatewayReference: true },
    });
    try {
      const response = await this.gateway.createRefund({
        amountCents: refund.amountCents,
        reference: refund.gatewayReference,
      });
      if (response.status !== 'pending') {
        throw new ServiceUnavailableException(
          'Refund gateway Staging returned an unexpected initial state.',
        );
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
        select: {
          id: true,
          amountCents: true,
          status: true,
          environment: true,
          simulated: true,
          gatewayStatus: true,
          createdAt: true,
          completedAt: true,
        },
      });
    } catch {
      return this.prisma.contractRefund.update({
        where: { id: refundId },
        data: { status: 'FAILED', gatewayStatus: 'gateway_error' },
        select: {
          id: true,
          amountCents: true,
          status: true,
          environment: true,
          simulated: true,
          gatewayStatus: true,
          createdAt: true,
          completedAt: true,
        },
      });
    }
  }

  private async requireActiveParticipant(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true },
    });
    if (
      !user ||
      user.status !== 'ACTIVE' ||
      (user.role !== 'CLIENT' && user.role !== 'PROVIDER')
    ) {
      throw new ForbiddenException('Only active contract participants can cancel contracts.');
    }
    return user;
  }

  private parseType(value: unknown): CancellationType {
    if (
      value === 'CLIENT_WITHDRAWAL' ||
      value === 'PROVIDER_WITHDRAWAL' ||
      value === 'MUTUAL_AGREEMENT'
    ) {
      return value;
    }
    throw new BadRequestException('Invalid cancellation type.');
  }

  private parseReason(value: unknown): string {
    if (typeof value !== 'string') {
      throw new BadRequestException('A cancellation reason is required.');
    }
    const reason = value.trim();
    if (reason.length < 1 || reason.length > 1000) {
      throw new BadRequestException('Cancellation reason must contain 1 to 1000 characters.');
    }
    return reason;
  }

  private parseRefundAmount(value: unknown, paidAmountCents: number): number {
    if (
      !Number.isSafeInteger(value) ||
      (value as number) < 0 ||
      (value as number) > paidAmountCents
    ) {
      throw new BadRequestException(
        'The agreed refund must be a non-negative integer not exceeding the amount already paid.',
      );
    }
    return value as number;
  }

  private refundReason(type: CancellationType) {
    return type === 'PROVIDER_WITHDRAWAL'
      ? 'Full refund requested after provider withdrawal.'
      : 'Refund requested according to the accepted cancellation agreement.';
  }

  private assertUuid(value: string, entity: string) {
    if (!UUID_PATTERN.test(value)) {
      throw new BadRequestException(`Invalid ${entity} identifier.`);
    }
  }
}
