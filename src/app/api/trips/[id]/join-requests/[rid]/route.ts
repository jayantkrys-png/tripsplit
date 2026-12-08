import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripAdmin,
  requireUser,
} from '@/lib/permissions';

const decisionSchema = z.object({
  decision: z.enum(['approve', 'decline']),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string; rid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, rid } = await context.params;
    const { trip } = await requireTripAdmin(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = decisionSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid decision.', 'VALIDATION_ERROR');
    }

    const request = await prisma.joinRequest.findUnique({
      where: { id: rid },
      include: { user: { select: { id: true, name: true } } },
    });
    if (!request || request.tripId !== id || request.status !== 'pending') {
      throw new HttpError(404, 'Pending join request not found.', 'NOT_FOUND');
    }

    const actorFirst = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      if (parsed.data.decision === 'approve') {
        await tx.joinRequest.update({
          where: { id: rid },
          data: { status: 'approved' },
        });
        await tx.tripMember.upsert({
          where: { tripId_userId: { tripId: id, userId: request.userId } },
          update: {},
          create: {
            tripId: id,
            userId: request.userId,
            role: 'member',
            joinedAt: new Date(),
          },
        });
        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: 'join_request_approved',
            entityType: 'join_request',
            entityId: rid,
            summary: `${actorFirst} approved ${request.user.name}'s join request`,
          },
        });
        await tx.notification.create({
          data: {
            userId: request.userId,
            type: 'join',
            tripId: id,
            tripName: trip.name,
            text: `Your request to join ${trip.name} was approved.`,
            ctaLabel: 'Open',
            ctaHref: `/trips/${id}`,
          },
        });
      } else {
        await tx.joinRequest.update({
          where: { id: rid },
          data: { status: 'declined' },
        });
        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: 'join_request_declined',
            entityType: 'join_request',
            entityId: rid,
            summary: `${actorFirst} declined ${request.user.name}'s request`,
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
