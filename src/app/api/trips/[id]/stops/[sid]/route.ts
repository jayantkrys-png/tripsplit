import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { computeRebuiltLegs, estimateDistanceKm } from '@/lib/domain/itinerary';
import {
  assertTripEditable,
  errorResponse,
  HttpError,
  requireTripMember,
  requireUser,
} from '@/lib/permissions';
import { updateStopSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; sid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, sid } = await context.params;
    const { trip } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const body = await req.json().catch(() => null);
    const parsed = updateStopSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid stop update.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const firstName = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      const stops = await tx.stop.findMany({
        where: { tripId: id, deletedAt: null },
        orderBy: { position: 'asc' },
      });
      const idx = stops.findIndex((s) => s.id === sid);
      if (idx < 0) throw new HttpError(404, 'Stop not found.', 'NOT_FOUND');

      if (d.action === 'move_up' || d.action === 'move_down') {
        if (idx === 0 || idx === stops.length - 1) {
          throw new HttpError(400, 'Origin and destination stops cannot be reordered.', 'ENDPOINT_FIXED');
        }
        const swapIdx = d.action === 'move_up' ? idx - 1 : idx + 1;
        if (swapIdx <= 0 || swapIdx >= stops.length - 1) {
          throw new HttpError(400, 'Cannot move past origin or destination.', 'INVALID_REORDER');
        }

        const reordered = [...stops];
        [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];

        for (let i = 0; i < reordered.length; i++) {
          await tx.stop.update({
            where: { id: reordered[i].id },
            data: { position: i, version: { increment: 1 } },
          });
        }

        const existingLegs = await tx.leg.findMany({ where: { tripId: id } });
        const rebuilt = computeRebuiltLegs(
          reordered.map((s) => s.id),
          existingLegs
        );
        const stopById = new Map(reordered.map((s) => [s.id, s]));
        await tx.leg.deleteMany({ where: { tripId: id } });
        for (const leg of rebuilt) {
          await tx.leg.create({
            data: {
              tripId: id,
              fromStopId: leg.fromStopId,
              toStopId: leg.toStopId,
              mode: leg.mode,
              distanceKm: estimateDistanceKm(
                stopById.get(leg.fromStopId)?.name ?? '',
                stopById.get(leg.toStopId)?.name ?? ''
              ),
            },
          });
        }

        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: 'stops_reordered',
            entityType: 'stop',
            entityId: sid,
            summary: `${firstName} reordered stops`,
          },
        });
      } else if (d.action === 'add_activity' && d.activityLabel) {
        const stop = stops[idx];
        await tx.activity.create({
          data: {
            stopId: stop.id,
            label: d.activityLabel,
          },
        });
        await tx.auditLog.create({
          data: {
            tripId: id,
            actorId: user.id,
            action: 'activity_added',
            entityType: 'stop',
            entityId: stop.id,
            summary: `${firstName} added ${d.activityLabel} to ${stop.name}`,
          },
        });
      } else {
        await tx.stop.update({
          where: { id: sid },
          data: {
            ...(d.name !== undefined ? { name: d.name } : {}),
            ...(d.arriveAt !== undefined ? { arriveAt: d.arriveAt } : {}),
            ...(d.departAt !== undefined ? { departAt: d.departAt } : {}),
            ...(d.notes !== undefined ? { notes: d.notes } : {}),
            version: { increment: 1 },
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; sid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, sid } = await context.params;
    const { trip } = await requireTripMember(id, user.id);
    assertTripEditable(trip.status);

    const firstName = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      const stops = await tx.stop.findMany({
        where: { tripId: id, deletedAt: null },
        orderBy: { position: 'asc' },
      });
      const idx = stops.findIndex((s) => s.id === sid);
      if (idx < 0) throw new HttpError(404, 'Stop not found.', 'NOT_FOUND');
      if (idx === 0 || idx === stops.length - 1 || stops.length <= 2) {
        throw new HttpError(400, 'Origin and destination stops cannot be removed.', 'ENDPOINT_FIXED');
      }

      const removed = stops[idx];
      await tx.stop.update({
        where: { id: sid },
        data: { deletedAt: new Date(), version: { increment: 1 } },
      });

      const remaining = stops.filter((s) => s.id !== sid);
      for (let i = 0; i < remaining.length; i++) {
        await tx.stop.update({
          where: { id: remaining[i].id },
          data: { position: i },
        });
      }

      const existingLegs = await tx.leg.findMany({ where: { tripId: id } });
      const rebuilt = computeRebuiltLegs(
        remaining.map((s) => s.id),
        existingLegs
      );
      const stopById = new Map(remaining.map((s) => [s.id, s]));
      await tx.leg.deleteMany({ where: { tripId: id } });
      for (const leg of rebuilt) {
        await tx.leg.create({
          data: {
            tripId: id,
            fromStopId: leg.fromStopId,
            toStopId: leg.toStopId,
            mode: leg.mode,
            distanceKm: estimateDistanceKm(
              stopById.get(leg.fromStopId)?.name ?? '',
              stopById.get(leg.toStopId)?.name ?? ''
            ),
          },
        });
      }

      await tx.auditLog.create({
        data: {
          tripId: id,
          actorId: user.id,
          action: 'stop_removed',
          entityType: 'stop',
          entityId: sid,
          summary: `${firstName} removed ${removed.name} (kept in history)`,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
