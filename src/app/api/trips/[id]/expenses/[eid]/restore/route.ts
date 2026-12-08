import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatMinor, normalizeCurrency } from '@/lib/domain';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripMember,
  requireUser,
} from '@/lib/permissions';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string; eid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, eid } = await context.params;
    const { trip, membership } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const existing = await prisma.expense.findUnique({ where: { id: eid } });
    if (!existing || existing.tripId !== id) {
      throw new HttpError(404, 'Expense not found.', 'NOT_FOUND');
    }

    if (membership.role !== 'admin' && existing.payerId !== user.id) {
      throw new HttpError(403, 'Only the payer or the trip admin can restore this expense.', 'FORBIDDEN');
    }

    const currency = normalizeCurrency(trip.currency);
    const actorFirst = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      await tx.expense.update({
        where: { id: eid },
        data: { deletedAt: null, deletedById: null, version: { increment: 1 } },
      });
      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'expense_restored',
          entityType: 'expense',
          entityId: eid,
          summary: `${actorFirst} restored ${existing.title} · ${formatMinor(existing.amountMinor, currency)}`,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
