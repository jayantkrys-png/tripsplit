import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripAdmin,
  requireUser,
} from '@/lib/permissions';
import { updateMemberSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; uid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, uid } = await context.params;
    const { trip } = await requireTripAdmin(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid member update.', 'VALIDATION_ERROR');
    }

    const target = trip.members.find((m) => m.userId === uid);
    if (!target) {
      throw new HttpError(404, 'Member not found on this trip.', 'NOT_FOUND');
    }

    if (target.role === 'admin' && parsed.data.leftAt !== undefined) {
      throw new HttpError(400, 'The trip admin cannot be marked as left.', 'ADMIN_PROTECTED');
    }

    const actorFirst = user.name.split(' ')[0];
    const targetFirst = target.user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      if (parsed.data.leftAt !== undefined) {
        const leftDate = parsed.data.leftAt ? new Date(parsed.data.leftAt) : null;
        await tx.tripMember.update({
          where: { id: target.id },
          data: { leftAt: leftDate },
        });
        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: leftDate ? 'member_left' : 'member_leave_reversed',
            entityType: 'member',
            entityId: uid,
            summary: leftDate
              ? `${actorFirst} marked ${targetFirst} as left from ${leftDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}`
              : `${actorFirst} reversed ${targetFirst}'s leave`,
          },
        });
      }

      if (parsed.data.role !== undefined && parsed.data.role !== target.role) {
        await tx.tripMember.update({
          where: { id: target.id },
          data: { role: parsed.data.role },
        });
        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: 'member_role_changed',
            entityType: 'member',
            entityId: uid,
            summary: `${actorFirst} made ${targetFirst} ${parsed.data.role}`,
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
