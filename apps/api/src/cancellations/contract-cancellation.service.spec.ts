import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContractCancellationService } from './contract-cancellation.service.js';

const clientId = '123e4567-e89b-42d3-a456-426614174000';
const providerId = '123e4567-e89b-42d3-a456-426614174001';
const contractId = '123e4567-e89b-42d3-a456-426614174002';
const cancellationId = '123e4567-e89b-42d3-a456-426614174003';
const refundId = '123e4567-e89b-42d3-a456-426614174004';
const now = new Date('2026-11-30T12:00:00.000Z');

describe('ContractCancellationService', () => {
  type MockFunction = ReturnType<typeof vi.fn>;
  let prisma: {
    user: { findUnique: MockFunction };
    $transaction: MockFunction;
    contractRefund: {
      findUniqueOrThrow: MockFunction;
      update: MockFunction;
      updateMany: MockFunction;
      findUnique: MockFunction;
    };
  };
  let transaction: {
    $queryRaw: MockFunction;
    contract: { findUnique: MockFunction; update: MockFunction };
    contractCancellation: {
      findFirst: MockFunction;
      create: MockFunction;
      findUnique: MockFunction;
      update: MockFunction;
      updateMany: MockFunction;
    };
    contractRefund: { create: MockFunction };
  };
  let gateway: {
    createRefund: MockFunction;
    performRefundAction: MockFunction;
  };
  let service: ContractCancellationService;

  beforeEach(() => {
    transaction = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      contract: {
        findUnique: vi.fn().mockResolvedValue({
          id: contractId,
          clientId,
          providerId,
          status: 'IN_PROGRESS',
          payments: [{ amountCents: 5_000 }, { amountCents: 2_500 }],
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      contractCancellation: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: cancellationId,
          status: 'CONFIRMED',
          type: 'PROVIDER_WITHDRAWAL',
        }),
        findUnique: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      contractRefund: {
        create: vi.fn().mockResolvedValue({
          id: refundId,
          amountCents: 7_500,
          gatewayReference: 'jf-refund-test',
        }),
      },
    };
    prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          role: 'PROVIDER',
          status: 'ACTIVE',
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => unknown) =>
          callback(transaction),
      ),
      contractRefund: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: refundId,
          amountCents: 7_500,
          gatewayReference: 'jf-refund-test',
        }),
        update: vi.fn().mockResolvedValue({
          id: refundId,
          amountCents: 7_500,
          status: 'PENDING',
          environment: 'staging',
          simulated: true,
          gatewayStatus: 'pending',
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue({
          id: refundId,
          status: 'PENDING',
          gatewayRefundId: 'refunds_demo',
        }),
      },
    };
    gateway = {
      createRefund: vi.fn().mockResolvedValue({
        id: 'refunds_demo',
        status: 'pending',
        environment: 'staging',
        simulated: true,
        createdAt: now.toISOString(),
        amount: 75,
        currency: 'BRL',
        reference: 'jf-refund-test',
      }),
      performRefundAction: vi.fn().mockResolvedValue({
        id: 'refunds_demo',
        status: 'refunded',
        environment: 'staging',
        simulated: true,
        createdAt: now.toISOString(),
      }),
    };
    service = new ContractCancellationService(
      prisma as never,
      gateway as never,
    );
  });

  it('cancels after provider withdrawal and requests a refund for all paid stages', async () => {
    const result = await service.requestCancellation(
      providerId,
      contractId,
      {
        type: 'PROVIDER_WITHDRAWAL',
        reason: 'Não poderei executar o serviço.',
      },
      now,
    );

    expect(transaction.contract.update).toHaveBeenCalledWith({
      where: { id: contractId },
      data: { status: 'CANCELLED' },
    });
    expect(transaction.contractRefund.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        contractId,
        amountCents: 7_500,
        requestedById: providerId,
      }),
    });
    expect(gateway.createRefund).toHaveBeenCalledWith({
      amountCents: 7_500,
      reference: 'jf-refund-test',
    });
    expect(result.refund).toMatchObject({
      id: refundId,
      status: 'PENDING',
      simulated: true,
    });
  });

  it('does not request a refund when the client withdraws voluntarily', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'CLIENT',
      status: 'ACTIVE',
    });
    const result = await service.requestCancellation(
      clientId,
      contractId,
      {
        type: 'CLIENT_WITHDRAWAL',
        reason: 'Desisti da contratação.',
      },
      now,
    );

    expect(transaction.contract.update).toHaveBeenCalledWith({
      where: { id: contractId },
      data: { status: 'CANCELLED' },
    });
    expect(transaction.contractRefund.create).not.toHaveBeenCalled();
    expect(gateway.createRefund).not.toHaveBeenCalled();
    expect(result.refund).toBeNull();
  });

  it('requires a mutual agreement refund amount to be within the amount already paid', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'CLIENT',
      status: 'ACTIVE',
    });
    await expect(
      service.requestCancellation(clientId, contractId, {
        type: 'MUTUAL_AGREEMENT',
        reason: 'Acordo entre as partes.',
        agreedRefundAmountCents: 7_501,
      }),
    ).rejects.toThrow('not exceeding the amount already paid');
    expect(transaction.contract.update).not.toHaveBeenCalled();
  });

  it('does not allow a non-administrator to simulate a refund', async () => {
    await expect(
      service.simulateRefund(providerId, refundId, 'refund', now),
    ).rejects.toThrow('Only active administrators');
    expect(gateway.performRefundAction).not.toHaveBeenCalled();
  });

  it('marks a refund as refunded only after the Staging response confirms the simulation', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'ADMIN',
      status: 'ACTIVE',
    });
    prisma.contractRefund.update.mockResolvedValueOnce({
      id: refundId,
      contractId,
      amountCents: 7_500,
      status: 'REFUNDED',
      environment: 'staging',
      simulated: true,
      gatewayStatus: 'refunded',
      createdAt: now,
      completedAt: now,
    });

    const result = await service.simulateRefund(
      clientId,
      refundId,
      'refund',
      now,
    );

    expect(gateway.performRefundAction).toHaveBeenCalledWith(
      'refunds_demo',
      'refund',
    );
    expect(prisma.contractRefund.update).toHaveBeenCalledWith({
      where: { id: refundId },
      data: {
        status: 'REFUNDED',
        gatewayStatus: 'refunded',
        environment: 'staging',
        simulated: true,
        completedAt: now,
      },
      select: expect.any(Object),
    });
    expect(result.status).toBe('REFUNDED');
    expect(result.simulated).toBe(true);
  });

  it('requires explicit counterparty confirmation before a mutual cancellation', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'CLIENT',
      status: 'ACTIVE',
    });
    transaction.contractCancellation.create.mockResolvedValueOnce({
      id: cancellationId,
      status: 'PENDING',
      type: 'MUTUAL_AGREEMENT',
      agreedRefundAmountCents: 2_000,
    });
    const proposal = await service.requestCancellation(
      clientId,
      contractId,
      {
        type: 'MUTUAL_AGREEMENT',
        reason: 'As partes concordaram em encerrar.',
        agreedRefundAmountCents: 2_000,
      },
      now,
    );
    expect(proposal.cancellation.status).toBe('PENDING');
    expect(transaction.contract.update).not.toHaveBeenCalled();
    expect(gateway.createRefund).not.toHaveBeenCalled();

    prisma.user.findUnique.mockResolvedValueOnce({
      role: 'PROVIDER',
      status: 'ACTIVE',
    });
    transaction.contractCancellation.findUnique
      .mockResolvedValueOnce({
        id: cancellationId,
        contractId,
        requestedById: clientId,
        counterpartyId: providerId,
        type: 'MUTUAL_AGREEMENT',
        status: 'PENDING',
        agreedRefundAmountCents: 2_000,
      })
      .mockResolvedValueOnce({
        id: cancellationId,
        contractId,
        requestedById: clientId,
        counterpartyId: providerId,
        status: 'PENDING',
        agreedRefundAmountCents: 2_000,
      });
    transaction.contractCancellation.update.mockResolvedValueOnce({
      id: cancellationId,
      status: 'CONFIRMED',
    });
    transaction.contractRefund.create.mockResolvedValueOnce({
      id: refundId,
      amountCents: 2_000,
      gatewayReference: 'jf-refund-mutual',
    });
    prisma.contractRefund.findUniqueOrThrow.mockResolvedValueOnce({
      id: refundId,
      amountCents: 2_000,
      gatewayReference: 'jf-refund-mutual',
    });
    prisma.contractRefund.update.mockResolvedValueOnce({
      id: refundId,
      amountCents: 2_000,
      status: 'PENDING',
      environment: 'staging',
      simulated: true,
      gatewayStatus: 'pending',
      createdAt: now,
      completedAt: null,
    });
    gateway.createRefund.mockResolvedValueOnce({
      id: 'refunds_mutual',
      status: 'pending',
      environment: 'staging',
      simulated: true,
      createdAt: now.toISOString(),
      amount: 20,
      currency: 'BRL',
      reference: 'jf-refund-mutual',
    });

    const confirmation = await service.respondToCancellation(
      providerId,
      cancellationId,
      'CONFIRM',
      now,
    );
    expect(transaction.contract.update).toHaveBeenCalledWith({
      where: { id: contractId },
      data: { status: 'CANCELLED' },
    });
    expect(transaction.contractRefund.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        cancellationId,
        amountCents: 2_000,
      }),
    });
    expect(confirmation.refund).toMatchObject({
      status: 'PENDING',
      amountCents: 2_000,
      simulated: true,
    });
  });

});
