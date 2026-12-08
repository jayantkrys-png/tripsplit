import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateRange, normalizeCurrency } from '@/lib/domain';
import { getInitials } from '@/lib/auth';
import { errorResponse, HttpError, requireUser } from '@/lib/permissions';
import { joinTripSchema } from '@/lib/validation';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const raw = (searchParams.get('code') || '').trim();
    if (!raw) {
      return NextResponse.json({ trip: null });
    }
    const upper = raw.toUpperCase();
    const lower = raw.toLowerCase();

    const trip = await prisma.trip.findFirst({
      where: {
        OR: [{ joinCode: upper }, { inviteSlug: lower }],
      },
      include: {
        createdBy: { select: { name: true, avatarColor: true } },
        stops: { where: { deletedAt: null }, orderBy: { position: 'asc' }, select: { name: true } },
        members: { select: { id: true } },
      },
    });

    if (!trip) {
      return NextResponse.json({ trip: null });
    }

    return NextResponse.json({
      trip: {
        id: trip.id,
        name: trip.name,
        joinCode: trip.joinCode,
        inviteSlug: trip.inviteSlug,
        route: trip.stops.map((s) => s.name),
        dateRangeLabel: formatDateRange(trip.startDate, trip.endDate),
        currency: normalizeCurrency(trip.currency),
        memberCount: trip.members.length,
        inviterFirstName: trip.createdBy.name.split(' ')[0],
        inviterInitials: getInitials(trip.createdBy.name),
        inviterColor: trip.createdBy.avatarColor,
        coverImage: trip.coverImage,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = joinTripSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid join code.', 'VALIDATION_ERROR');
    }

    const raw = parsed.data.codeOrSlug.trim();
    const upper = raw.toUpperCase();
    const lower = raw.toLowerCase();

    const trip = await prisma.trip.findFirst({
      where: {
        OR: [{ joinCode: upper }, { inviteSlug: lower }],
      },
      include: {
        members: true,
      },
    });

    if (!trip) {
      throw new HttpError(404, 'No trip matched that join code or invite link.', 'NOT_FOUND');
    }

    if (trip.status === 'closed') {
      throw new HttpError(403, 'This trip has already closed.', 'TRIP_CLOSED');
    }

    const alreadyMember = trip.members.find((m) => m.userId === user.id);
    if (alreadyMember) {
      return NextResponse.json({ tripId: trip.id, status: 'already_member' });
    }

    const joinedAt = new Date();
    const firstName = user.name.split(' ')[0];

    await prisma.$transaction(async (tx) => {
      await tx.tripMember.create({
        data: {
          tripId: trip.id,
          userId: user.id,
          role: 'member',
          joinedAt,
        },
      });

      await tx.auditLog.create({
        data: {
          tripId: trip.id,
          actorId: user.id,
          action: 'member_joined',
          entityType: 'member',
          entityId: user.id,
          summary: `${firstName} joined via invite link`,
        },
      });

      await tx.notification.create({
        data: {
          userId: trip.createdById,
          type: 'join',
          tripId: trip.id,
          tripName: trip.name,
          text: `${user.name} joined ${trip.name}. They are excluded from earlier expenses by default.`,
          ctaLabel: 'Members',
          ctaHref: `/trips/${trip.id}?tab=Members`,
        },
      });
    });

    return NextResponse.json({
      tripId: trip.id,
      status: 'joined',
      joinedAt: joinedAt.toISOString(),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
