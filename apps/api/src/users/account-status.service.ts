import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AccountStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const REVOCATION_REASON: Partial<
  Record<AccountStatus, 'ADMIN_BLOCK' | 'ACCOUNT_DEACTIVATED'>
> = {
  ADMIN_BLOCKED: 'ADMIN_BLOCK',
  DEACTIVATED: 'ACCOUNT_DEACTIVATED',
};

@Injectable()
export class AccountStatusService {
  constructor(private readonly prisma: PrismaService) {}

  async transition(
    userId: string,
    nextStatus: AccountStatus,
    now = new Date(),
  ): Promise<{ status: AccountStatus; revokedSessions: number }> {
    if (
      typeof userId !== 'string' ||
      userId.length === 0 ||
      !['ACTIVE', 'ADMIN_BLOCKED', 'DEACTIVATED'].includes(nextStatus)
    ) {
      throw new TypeError('A valid account status transition is required.');
    }

    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
      `;
      const user = await transaction.user.findUnique({
        where: { id: userId },
        select: { status: true },
      });
      if (!user) throw new NotFoundException('Account not found.');

      if (user.status === nextStatus) {
        const revocationReason = REVOCATION_REASON[nextStatus];
        const revokedSessions = revocationReason
          ? (
              await transaction.session.updateMany({
                where: { userId, revokedAt: null },
                data: { revokedAt: now, revocationReason },
              })
            ).count
          : 0;
        return { status: user.status, revokedSessions };
      }

      const allowed =
        (user.status === 'ACTIVE' &&
          (nextStatus === 'ADMIN_BLOCKED' || nextStatus === 'DEACTIVATED')) ||
        (user.status === 'ADMIN_BLOCKED' &&
          (nextStatus === 'ACTIVE' || nextStatus === 'DEACTIVATED'));
      if (!allowed) {
        throw new ConflictException('Account status transition is not allowed.');
      }

      await transaction.user.update({
        where: { id: userId },
        data: { status: nextStatus },
      });

      const revocationReason = REVOCATION_REASON[nextStatus];
      const revokedSessions = revocationReason
        ? (
            await transaction.session.updateMany({
              where: { userId, revokedAt: null },
              data: {
                revokedAt: now,
                revocationReason,
              },
            })
          ).count
        : 0;

      return { status: nextStatus, revokedSessions };
    });
  }
}
