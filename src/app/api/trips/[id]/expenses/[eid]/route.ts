import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatMinor, normalizeCurrency } from '@/lib/domain';
import { resolveAndValidateExpenseShares } from '@/lib/expense-service';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripMember,
  requireUser,
} from '@/lib/permissions';
import { expenseWriteSchema } from '@/lib/validation';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string; eid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, eid } = await context.params;
    const { trip, membership } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const existing = await prisma.expense.findUnique({
      where: { id: eid },
      include: { shares: true },
    });
    if (!existing || existing.tripId !== id) {
      throw new HttpError(404, 'Expense not found.', 'NOT_FOUND');
    }

    if (membership.role !== 'admin' && existing.payerId !== user.id) {
      throw new HttpError(403, 'Only the payer or the trip admin can edit this expense.', 'FORBIDDEN');
    }

    const body = await req.json().catch(() => null);
    const parsed = expenseWriteSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid expense.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const clientVersion = d.version ?? Number(req.headers.get('if-match') || '0');
    if (!clientVersion || clientVersion !== existing.version) {
      throw new HttpError(
        409,
        `Someone edited "${existing.title}" while you were editing it. Your version wasn't saved, so nothing was overwritten.`,
        'VERSION_CONFLICT',
        { latestVersion: existing.version, title: existing.title }
      );
    }

    const expenseDate = new Date(d.date.includes('T') ? d.date : `${d.date}T12:00:00Z`);
    const { orderedParticipants, shareMap, overrideIds, hasAdminOverride } =
      resolveAndValidateExpenseShares({
        members: trip.members,
        actorRole: membership.role,
        payerId: d.payerId,
        expenseDate,
        amountMinor: d.amountMinor,
        splitType: d.splitType,
        participantIds: d.participantIds,
        exactShares: d.exactShares,
        overrideUserIds: d.overrideUserIds,
        currency: trip.currency,
      });

    const currency = normalizeCurrency(trip.currency);
    const actorFirst = user.name.split(' ')[0];

    const updated = await prisma.$transaction(async (tx) => {
      const updateResult = await tx.expense.updateMany({
        where: { id: eid, version: existing.version },
        data: {
          title: d.title,
          amountMinor: d.amountMinor,
          category: d.category,
          date: expenseDate,
          payerId: d.payerId,
          splitType: d.splitType,
          isFixed: d.isFixed,
          hasAdminOverride,
          version: { increment: 1 },
        },
      });

      if (updateResult.count === 0) {
        throw new HttpError(
          409,
          `Someone edited "${existing.title}" while you were editing it. Your version wasn't saved, so nothing was overwritten.`,
          'VERSION_CONFLICT'
        );
      }

      await tx.expenseShare.deleteMany({ where: { expenseId: eid } });
      await tx.expenseShare.createMany({
        data: orderedParticipants.map((uid) => ({
          expenseId: eid,
          userId: uid,
          amountMinor: shareMap[uid],
          adminOverride: overrideIds.has(uid),
        })),
      });

      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'expense_edited',
          entityType: 'expense',
          entityId: eid,
          summary: `${actorFirst} updated ${d.title} · ${formatMinor(d.amountMinor, currency)}`,
        },
      });

      return tx.expense.findUnique({ where: { id: eid }, include: { shares: true } });
    });

    return NextResponse.json({ expense: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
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
      throw new HttpError(403, 'Only the payer or the trip admin can remove this expense.', 'FORBIDDEN');
    }

    const currency = normalizeCurrency(trip.currency);
    const actorFirst = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      await tx.expense.update({
        where: { id: eid },
        data: {
          deletedAt: new Date(),
          deletedById: user.id,
          version: { increment: 1 },
        },
      });
      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'expense_removed',
          entityType: 'expense',
          entityId: eid,
          summary: `${actorFirst} removed ${existing.title} · ${formatMinor(existing.amountMinor, currency)}`,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
