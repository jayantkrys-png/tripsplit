import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateRange } from '@/lib/domain';
import { getInitials } from '@/lib/auth';
import { errorResponse, requireUser } from '@/lib/permissions';

export async function GET() {
  try {
    const user = await requireUser();

    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: user.id }, { userBId: user.id }],
      },
      include: {
        userA: { select: { id: true, name: true, username: true, avatarColor: true, openTripsVis: true } },
        userB: { select: { id: true, name: true, username: true, avatarColor: true, openTripsVis: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const acceptedFriendIds: string[] = [];
    const friends: Array<{ id: string; name: string; initials: string; avatarColor: string; note: string }> = [];
    const incomingFriendRequests: Array<{ id: string; name: string; initials: string; avatarColor: string; note: string }> = [];
    const sentFriendRequests: Array<{ id: string; name: string }> = [];

    for (const f of friendships) {
      const other = f.userAId === user.id ? f.userB : f.userA;
      if (f.status === 'accepted') {
        acceptedFriendIds.push(other.id);
        friends.push({
          id: other.id,
          name: other.name,
          initials: getInitials(other.name),
          avatarColor: other.avatarColor,
          note: `@${other.username}`,
        });
      } else if (f.status === 'pending') {
        if (f.requestedById === user.id) {
          sentFriendRequests.push({ id: f.id, name: other.name });
        } else {
          incomingFriendRequests.push({
            id: f.id,
            name: other.name,
            initials: getInitials(other.name),
            avatarColor: other.avatarColor,
            note: `@${other.username} wants to connect`,
          });
        }
      }
    }

    // Open trips only from accepted friends whose privacy allows friends to see open trips
    const openTripsRaw = acceptedFriendIds.length
      ? await prisma.trip.findMany({
          where: {
            isOpen: true,
            status: { not: 'closed' },
            createdById: { in: acceptedFriendIds },
            createdBy: { openTripsVis: 'Friends only' },
          },
          include: {
            createdBy: { select: { id: true, name: true, avatarColor: true } },
            stops: { where: { deletedAt: null }, orderBy: { position: 'asc' }, select: { name: true } },
            members: { select: { userId: true } },
            joinRequests: { where: { userId: user.id } },
          },
          orderBy: { startDate: 'asc' },
        })
      : [];

    const openTrips = openTripsRaw.map((t) => {
      const isMember = t.members.some((m) => m.userId === user.id);
      const myReq = t.joinRequests[0];
      return {
        id: t.id,
        name: t.name,
        route: t.stops.map((s) => s.name).join(' → ') || `${t.originName} → ${t.destinationName}`,
        dateRangeLabel: formatDateRange(t.startDate, t.endDate),
        hostFirstName: t.createdBy.name.split(' ')[0],
        hostInitials: getInitials(t.createdBy.name),
        hostColor: t.createdBy.avatarColor,
        goingCount: t.members.length,
        requireApproval: t.requireApproval,
        coverImage: t.coverImage,
        membershipState: isMember
          ? 'joined'
          : myReq?.status === 'pending'
          ? 'pending'
          : 'none',
      };
    });

    const myJoinRequests = await prisma.joinRequest.findMany({
      where: { userId: user.id },
      include: {
        trip: {
          include: { createdBy: { select: { name: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      openTrips,
      friends,
      incomingFriendRequests,
      sentFriendRequests,
      myJoinRequests: myJoinRequests.map((jr) => ({
        id: jr.id,
        tripId: jr.tripId,
        tripName: jr.trip.name,
        hostLabel: `${jr.trip.createdBy.name.split(' ')[0]}'s trip`,
        status: jr.status,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
