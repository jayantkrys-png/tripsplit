import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TRAVEL_MODES, type TravelMode } from '@/lib/domain/itinerary';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripMember,
  requireUser,
} from '@/lib/permissions';
import { updateLegSchema } from '@/lib/validation';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string; lid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, lid } = await context.params;
    const { trip } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = updateLegSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid travel mode.', 'VALIDATION_ERROR');
    }

    const leg = await prisma.leg.findUnique({
      where: { id: lid },
      include: { fromStop: true, toStop: true },
    });
    if (!leg || leg.tripId !== id) {
      throw new HttpError(404, 'Leg not found.', 'NOT_FOUND');
    }

    if (parsed.data.version !== undefined && parsed.data.version !== leg.version) {
      throw new HttpError(
        409,
        'Someone else updated this leg while you were editing it. Reload the latest plan before saving.',
        'VERSION_CONFLICT'
      );
    }

    const firstName = user.name.split(' ')[0];
    const modeLabel = TRAVEL_MODES[parsed.data.mode as TravelMode].label;

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.leg.update({
        where: { id: lid },
        data: {
          mode: parsed.data.mode,
          version: { increment: 1 },
        },
      });
      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'leg_mode_set',
          entityType: 'leg',
          entityId: lid,
          summary: `${firstName} set ${leg.fromStop.name} → ${leg.toStop.name} to ${modeLabel}`,
        },
      });
      return res;
    });

    return NextResponse.json({ leg: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
