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

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const { trip, membership } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = expenseWriteSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid expense.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const expenseDate = new Date(d.date.includes('T') ? d.date : `${d.date}T12:00:00Z`);
    if (Number.isNaN(expenseDate.getTime())) {
      throw new HttpError(400, 'Invalid expense date.', 'VALIDATION_ERROR');
    }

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
    const memberById = new Map(trip.members.map((m) => [m.userId, m]));

    const created = await prisma.$transaction(async (tx) => {
      const expense = await tx.expense.create({
        data: {
          tripId: id,
          title: d.title,
          amountMinor: d.amountMinor,
          category: d.category,
          date: expenseDate,
          payerId: d.payerId,
          splitType: d.splitType,
          isFixed: d.isFixed,
          hasAdminOverride,
          createdById: user.id,
          shares: {
            create: orderedParticipants.map((uid) => ({
              userId: uid,
              amountMinor: shareMap[uid],
              adminOverride: overrideIds.has(uid),
            })),
          },
        },
        include: { shares: true },
      });

      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'expense_added',
          entityType: 'expense',
          entityId: expense.id,
          summary: `${actorFirst} added ${d.title} · ${formatMinor(d.amountMinor, currency)}`,
        },
      });

      for (const uid of overrideIds) {
        const targetName = memberById.get(uid)?.user.name.split(' ')[0] ?? 'member';
        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: 'admin_override_late_joiner',
            entityType: 'expense',
            entityId: expense.id,
            summary: `${actorFirst} included ${targetName} in ${d.title} (admin override)`,
          },
        });
      }

      const otherParticipants = orderedParticipants.filter((uid) => uid !== user.id);
      if (otherParticipants.length > 0) {
        await tx.notification.createMany({
          data: otherParticipants.map((uid) => ({
            userId: uid,
            type: 'expense',
            tripId: id,
            tripName: trip.name,
            text: `${actorFirst} added ${d.title} · ${formatMinor(d.amountMinor, currency)}. Your share is ${formatMinor(shareMap[uid], currency)}.`,
            ctaLabel: 'View',
            ctaHref: `/trips/${id}?tab=Expenses`,
          })),
        });
      }

      return expense;
    });

    return NextResponse.json({ expense: created }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
