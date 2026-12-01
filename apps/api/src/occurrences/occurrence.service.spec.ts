import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OccurrenceService } from './occurrence.service.js';

const clientId = '123e4567-e89b-42d3-a456-426614174000';
const providerId = '123e4567-e89b-42d3-a456-426614174001';
const adminId = '123e4567-e89b-42d3-a456-426614174002';
const occurrenceId = '123e4567-e89b-42d3-a456-426614174003';
const contractId = '123e4567-e89b-42d3-a456-426614174004';
const now = new Date('2026-11-30T12:00:00.000Z');

describe('OccurrenceService', () => {
  type MockFunction = ReturnType<typeof vi.fn>;
  let transaction: {
    $queryRaw: MockFunction;
    user: { findUnique: MockFunction; count: MockFunction };
    contract: { findUnique: MockFunction };
    occurrence: {
      create: MockFunction;
      findUnique: MockFunction;
      update: MockFunction;
    };
    occurrenceMessage: {
      create: MockFunction;
      findFirst: MockFunction;
      update: MockFunction;
    };
    occurrenceAudit: { create: MockFunction };
  };
  let prisma: {
    user: { findUnique: MockFunction };
    $transaction: MockFunction;
    occurrence: { findMany: MockFunction; findUnique: MockFunction };
    occurrenceMessage: { findFirst: MockFunction };
  };
  let service: OccurrenceService;

  beforeEach(() => {
    transaction = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      user: {
        findUnique: vi.fn().mockResolvedValue({
          role: 'CLIENT',
          status: 'ACTIVE',
        }),
        count: vi.fn().mockResolvedValue(1),
      },
      contract: {
        findUnique: vi.fn().mockResolvedValue({
          id: contractId,
          clientId,
          providerId,
          status: 'IN_PROGRESS',
          completedAt: null,
        }),
      },
      occurrence: {
        create: vi.fn().mockResolvedValue({
          id: occurrenceId,
          contractId,
          openedById: clientId,
          counterpartyId: providerId,
          status: 'OPEN',
          responseDueAt: new Date(now.getTime() + 48 * 60 * 60_000),
        }),
        findUnique: vi.fn(),
        update: vi.fn().mockResolvedValue({
          id: occurrenceId,
          status: 'UNDER_REVIEW',
        }),
      },
      occurrenceMessage: {
        create: vi.fn().mockResolvedValue({
          id: '123e4567-e89b-42d3-a456-426614174005',
          occurrenceId,
          authorId: providerId,
          body: 'Vou apresentar os esclarecimentos.',
        }),
        findFirst: vi.fn(),
        update: vi.fn(),
      },
      occurrenceAudit: { create: vi.fn().mockResolvedValue({}) },
    };
    prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          role: 'CLIENT',
          status: 'ACTIVE',
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => unknown) =>
          callback(transaction),
      ),
      occurrence: {
        findMany: vi.fn().mockResolvedValue([]),
        findUnique: vi.fn(),
      },
      occurrenceMessage: { findFirst: vi.fn() },
    };
    service = new OccurrenceService(prisma as never, {} as never);
  });

  it('opens an occurrence for a participant while the contract is active', async () => {
    const result = await service.open(
      clientId,
      contractId,
      {
        reason: 'SERVICE_NOT_DELIVERED',
        description: 'O serviço não foi executado conforme o combinado.',
      },
      now,
    );
    expect(result.status).toBe('OPEN');
    expect(result.responseDueAt).toEqual(
      new Date(now.getTime() + 48 * 60 * 60_000),
    );
    expect(transaction.occurrenceAudit.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        occurrenceId,
        actorId: clientId,
        action: 'OPENED',
      }),
    });
  });

  it('allows an occurrence up to seven days after a completed and paid contract', async () => {
    transaction.contract.findUnique.mockResolvedValueOnce({
      id: contractId,
      clientId,
      providerId,
      status: 'PAID',
      completedAt: new Date(now.getTime() - 6 * 24 * 60 * 60_000),
    });
    await expect(
      service.open(clientId, contractId, {
        reason: 'QUALITY',
        description: 'Problema identificado após a conclusão.',
      }, now),
    ).resolves.toMatchObject({ status: 'OPEN' });
  });

  it('rejects an occurrence opened after the seven-day completion window', async () => {
    transaction.contract.findUnique.mockResolvedValueOnce({
      id: contractId,
      clientId,
      providerId,
      status: 'PAID',
      completedAt: new Date(now.getTime() - 8 * 24 * 60 * 60_000),
    });
    await expect(
      service.open(clientId, contractId, {
        reason: 'QUALITY',
        description: 'Problema identificado após a conclusão.',
      }, now),
    ).rejects.toThrow('opening period has ended');
  });

  it('records the counterparty response within 48 hours', async () => {
    transaction.occurrence.findUnique.mockResolvedValueOnce({
      id: occurrenceId,
      openedById: clientId,
      counterpartyId: providerId,
      status: 'OPEN',
      responseDueAt: new Date(now.getTime() + 60_000),
      counterpartyRespondedAt: null,
    });
    transaction.user.findUnique.mockResolvedValueOnce({
      role: 'PROVIDER',
      status: 'ACTIVE',
    });
    const result = await service.addMessage(
      providerId,
      occurrenceId,
      'Vou apresentar os esclarecimentos.',
      [],
      now,
    );
    expect(result.authorId).toBe(providerId);
    expect(transaction.occurrence.update).toHaveBeenCalledWith({
      where: { id: occurrenceId },
      data: {
        counterpartyRespondedAt: now,
        status: 'UNDER_REVIEW',
      },
    });
  });

  it('does not allow an administrator to decide before response or deadline', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'ADMIN',
      status: 'ACTIVE',
    });
    transaction.occurrence.findUnique.mockResolvedValueOnce({
      id: occurrenceId,
      status: 'OPEN',
      responseDueAt: new Date(now.getTime() + 60_000),
      counterpartyRespondedAt: null,
      assignedAdminId: null,
    });
    await expect(
      service.decide(
        adminId,
        occurrenceId,
        { result: 'INCONCLUSIVE', reason: 'Ainda aguardando manifestação.' },
        now,
      ),
    ).rejects.toThrow('response window is still open');
    expect(transaction.occurrence.update).not.toHaveBeenCalled();
  });

  it('allows a participant to request only one review within 48 hours', async () => {
    transaction.occurrence.findUnique.mockResolvedValueOnce({
      id: occurrenceId,
      status: 'DECIDED',
      decisionPublishedAt: new Date(now.getTime() - 60_000),
      reviewRequestedAt: null,
      contract: { clientId, providerId },
    });
    const result = await service.requestReview(
      clientId,
      occurrenceId,
      'A decisão não considerou o comprovante anexado.',
      now,
    );
    expect(result.status).toBe('UNDER_REVISION');
    expect(transaction.occurrence.update).toHaveBeenCalledWith({
      where: { id: occurrenceId },
      data: expect.objectContaining({
        status: 'UNDER_REVISION',
        reviewRequestedById: clientId,
        reviewRequestedAt: now,
      }),
    });
  });

  it('prevents the original administrator from reviewing when another admin is available', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'ADMIN',
      status: 'ACTIVE',
    });
    transaction.occurrence.findUnique.mockResolvedValueOnce({
      id: occurrenceId,
      status: 'UNDER_REVISION',
      decidedById: adminId,
      reviewRequestedAt: now,
      reviewedAt: null,
    });
    transaction.user.count.mockResolvedValueOnce(1);
    await expect(
      service.decideReview(
        adminId,
        occurrenceId,
        { result: 'UNFOUNDED', reason: 'Revisão independente.' },
        now,
      ),
    ).rejects.toThrow('original decision maker cannot review');
    expect(transaction.occurrence.update).not.toHaveBeenCalled();
  });
});
