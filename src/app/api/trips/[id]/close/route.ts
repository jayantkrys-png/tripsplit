import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { computeBalances, computeSettlement } from '@/lib/domain';
import {
  errorResponse,
  HttpError,
  requireTripAdmin,
  requireUser,
} from '@/lib/permissions';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const { trip } = await requireTripAdmin(id, user.id);

    if (trip.status === 'closed') {
      throw new HttpError(400, 'This trip is already closed.', 'ALREADY_CLOSED');
    }

    const closedAt = new Date();
    const firstName = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      const expenses = await tx.expense.findMany({
        where: { tripId: id },
        include: { shares: true },
      });

      const memberIds = trip.members.map((m) => m.userId);
      const balances = computeBalances(
        expenses.map((e) => ({
          id: e.id,
          amountMinor: e.amountMinor,
          category: e.category,
          date: e.date,
          payerId: e.payerId,
          deletedAt: e.deletedAt,
          shares: e.shares.map((s) => ({ userId: s.userId, amountMinor: s.amountMinor })),
        })),
        memberIds
      );
      const transfers = computeSettlement(balances);

      await tx.transfer.deleteMany({ where: { tripId: id } });
      if (transfers.length > 0) {
        await tx.transfer.createMany({
          data: transfers.map((t) => ({
            tripId: id,
            fromUserId: t.fromUserId,
            toUserId: t.toUserId,
            amountMinor: t.amountMinor,
          })),
        });
      }

      await tx.trip.update({
        where: { id },
        data: { status: 'closed', closedAt, version: { increment: 1 } },
      });

      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'trip_closed',
          entityType: 'trip',
          entityId: id,
          summary: `${firstName} closed the trip and calculated ${transfers.length} transfer${transfers.length === 1 ? '' : 's'}`,
        },
      });

      const otherMemberIds = memberIds.filter((uid) => uid !== user.id);
      if (otherMemberIds.length > 0) {
        await tx.notification.createMany({
          data: otherMemberIds.map((uid) => ({
            userId: uid,
            type: 'settle',
            tripId: id,
            tripName: trip.name,
            text: `${trip.name} was closed. Review your settlement summary.`,
            ctaLabel: 'Settlement',
            ctaHref: `/trips/${id}/settlement`,
          })),
        });
      }
    });

    return NextResponse.json({ ok: true, closedAt: closedAt.toISOString() });
  } catch (err) {
    return errorResponse(err);
  }
}
