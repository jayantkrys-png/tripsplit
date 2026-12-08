import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchDestinationPhoto } from '@/lib/adapters/images';
import { computeRebuiltLegs, estimateDistanceKm } from '@/lib/domain/itinerary';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripMember,
  requireUser,
} from '@/lib/permissions';
import { insertStopSchema } from '@/lib/validation';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const { trip } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = insertStopSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid stop.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const firstName = user.name.split(' ')[0];
    const stopImageUrl = await fetchDestinationPhoto(d.name);

    const createdStop = await prisma.$transaction(async (tx) => {
      const stops = await tx.stop.findMany({
        where: { tripId: id, deletedAt: null },
        orderBy: { position: 'asc' },
      });
      if (d.afterPosition >= stops.length - 1) {
        throw new HttpError(400, 'Insert position must be between two stops.', 'INVALID_POSITION');
      }

      const stopA = stops[d.afterPosition];
      const stopB = stops[d.afterPosition + 1];

      // Shift stops after insert point
      const toShift = stops.slice(d.afterPosition + 1);
      for (let idx = toShift.length - 1; idx >= 0; idx--) {
        await tx.stop.update({
          where: { id: toShift[idx].id },
          data: { position: toShift[idx].position + 1 },
        });
      }

      const newStop = await tx.stop.create({
        data: {
          tripId: id,
          position: d.afterPosition + 1,
          name: d.name,
          arriveAt: d.arriveAt ?? null,
          departAt: d.departAt ?? null,
          stayLabel: 'Day stop',
          notes: d.notes ?? '',
          imageUrl: stopImageUrl,
        },
      });

      const updatedStops = [
        ...stops.slice(0, d.afterPosition + 1),
        newStop,
        ...stops.slice(d.afterPosition + 1),
      ];
      const existingLegs = await tx.leg.findMany({ where: { tripId: id } });
      const rebuilt = computeRebuiltLegs(
        updatedStops.map((s) => s.id),
        existingLegs
      );

      await tx.leg.deleteMany({ where: { tripId: id } });
      const stopById = new Map(updatedStops.map((s) => [s.id, s]));

      for (const leg of rebuilt) {
        let mode = leg.mode;
        if (leg.fromStopId === stopA.id && leg.toStopId === newStop.id && d.modeBefore !== undefined) {
          mode = d.modeBefore;
        }
        if (leg.fromStopId === newStop.id && leg.toStopId === stopB.id && d.modeAfter !== undefined) {
          mode = d.modeAfter;
        }
        const fromName = stopById.get(leg.fromStopId)?.name ?? '';
        const toName = stopById.get(leg.toStopId)?.name ?? '';
        await tx.leg.create({
          data: {
            tripId: id,
            fromStopId: leg.fromStopId,
            toStopId: leg.toStopId,
            mode,
            distanceKm: estimateDistanceKm(fromName, toName),
          },
        });
      }

      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'stop_inserted',
          entityType: 'stop',
          entityId: newStop.id,
          summary: `${firstName} inserted ${d.name} between ${stopA.name} and ${stopB.name}`,
        },
      });

      const otherMembers = trip.members.filter((m) => m.userId !== user.id).map((m) => m.userId);
      if (otherMembers.length > 0 && (!d.modeBefore || !d.modeAfter)) {
        await tx.notification.createMany({
          data: otherMembers.map((uid) => ({
            userId: uid,
            type: 'route',
            tripId: id,
            tripName: trip.name,
            text: `${firstName} inserted ${d.name} between ${stopA.name} and ${stopB.name}. Confirm travel modes.`,
            ctaLabel: 'Confirm',
            ctaHref: `/trips/${id}?tab=Itinerary`,
          })),
        });
      }

      return newStop;
    });

    return NextResponse.json({ stop: createdStop }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
