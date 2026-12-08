import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { errorResponse, HttpError, requireTripMember, requireUser } from '@/lib/permissions';

const patchTransferSchema = z.object({
  paid: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ tid: string }> }
) {
  try {
    const user = await requireUser();
    const { tid } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = patchTransferSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid paid status.', 'VALIDATION_ERROR');
    }

    const transfer = await prisma.transfer.findUnique({ where: { id: tid } });
    if (!transfer) {
      throw new HttpError(404, 'Transfer not found.', 'NOT_FOUND');
    }

    const { membership } = await requireTripMember(transfer.tripId, user.id);
    const isParticipant = transfer.fromUserId === user.id || transfer.toUserId === user.id;
    if (!isParticipant && membership.role !== 'admin') {
      throw new HttpError(403, 'Only transfer participants or the trip admin can update payment notes.', 'FORBIDDEN');
    }

    const updated = await prisma.transfer.update({
      where: { id: tid },
      data: { paidAt: parsed.data.paid ? new Date() : null },
    });

    return NextResponse.json({
      id: updated.id,
      paidAt: updated.paidAt ? updated.paidAt.toISOString() : null,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
