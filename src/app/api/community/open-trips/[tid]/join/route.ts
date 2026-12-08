import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { errorResponse, HttpError, requireUser } from '@/lib/permissions';

export async function POST(
  _req: Request,
  context: { params: Promise<{ tid: string }> }
) {
  try {
    const user = await requireUser();
    const { tid } = await context.params;

    const trip = await prisma.trip.findUnique({
      where: { id: tid },
      include: { members: true },
    });
    if (!trip || !trip.isOpen || trip.status === 'closed') {
      throw new HttpError(404, 'Open trip not found.', 'NOT_FOUND');
    }

    // Verify friendship with trip creator
    const [userAId, userBId] = [user.id, trip.createdById].sort();
    const friendship = await prisma.friendship.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
    });
    if (!friendship || friendship.status !== 'accepted') {
      throw new HttpError(403, 'Only friends of the trip host can join this open trip.', 'NOT_FRIENDS');
    }

    if (trip.members.some((m) => m.userId === user.id)) {
      return NextResponse.json({ status: 'joined', tripId: trip.id });
    }

    const firstName = user.name.split(' ')[0];

    if (!trip.requireApproval) {
      const joinedAt = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.tripMember.create({
          data: { tripId: trip.id, userId: user.id, role: 'member', joinedAt },
        });
        await tx.auditLog.create({
          data: {
            tripId: trip.id,
            actorId: user.id,
            action: 'member_joined',
            entityType: 'member',
            entityId: user.id,
            summary: `${firstName} joined the open trip`,
          },
        });
        await tx.notification.create({
          data: {
            userId: trip.createdById,
            type: 'join',
            tripId: trip.id,
            tripName: trip.name,
            text: `${user.name} joined ${trip.name}.`,
            ctaLabel: 'Members',
            ctaHref: `/trips/${trip.id}?tab=Members`,
          },
        });
      });
      return NextResponse.json({ status: 'joined', tripId: trip.id });
    }

    await prisma.$transaction(async (tx) => {
      await tx.joinRequest.upsert({
        where: { tripId_userId: { tripId: trip.id, userId: user.id } },
        update: { status: 'pending' },
        create: {
          tripId: trip.id,
          userId: user.id,
          note: 'Requested via open trips',
          status: 'pending',
        },
      });
      await tx.notification.create({
        data: {
          userId: trip.createdById,
          type: 'join',
          tripId: trip.id,
          tripName: trip.name,
          text: `${user.name} asked to join ${trip.name}.`,
          ctaLabel: 'Review',
          ctaHref: `/trips/${trip.id}?tab=Members`,
        },
      });
    });

    return NextResponse.json({ status: 'pending', tripId: trip.id });
  } catch (err) {
    return errorResponse(err);
  }
}
