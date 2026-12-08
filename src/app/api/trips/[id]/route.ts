import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripAdmin,
  requireTripMember,
  requireUser,
} from '@/lib/permissions';
import { getTripWorkspaceData } from '@/lib/trips';
import { updateTripSchema } from '@/lib/validation';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await requireTripMember(id, user.id);
    const payload = await getTripWorkspaceData(id, user.id);
    if (!payload) throw new HttpError(404, 'Trip not found.', 'NOT_FOUND');
    return NextResponse.json(payload);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const { trip } = await requireTripAdmin(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = updateTripSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid trip update.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const updated = await prisma.trip.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.membersCanInvite !== undefined ? { membersCanInvite: d.membersCanInvite } : {}),
        ...(d.requireApproval !== undefined ? { requireApproval: d.requireApproval } : {}),
        ...(d.isOpen !== undefined ? { isOpen: d.isOpen } : {}),
        ...(d.travelPref !== undefined ? { travelPref: d.travelPref } : {}),
        version: { increment: 1 },
      },
    });

    return NextResponse.json({ trip: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
