import { prisma } from '@/lib/prisma';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { formatDateRange, normalizeCurrency } from '@/lib/domain';
import { getInitials } from '@/lib/auth';
import { requirePageUser } from '@/lib/shell-data';

export default async function DashboardPage() {
  const { user, shellUser, unreadCount } = await requirePageUser();

  const memberships = await prisma.tripMember.findMany({
    where: { userId: user.id },
    include: {
      trip: {
        include: {
          members: {
            include: {
              user: { select: { name: true, avatarColor: true } },
            },
            orderBy: { joinedAt: 'asc' },
          },
          stops: {
            where: { deletedAt: null },
            orderBy: { position: 'asc' },
            select: { name: true },
          },
        },
      },
    },
    orderBy: { trip: { startDate: 'asc' } },
  });

  const now = Date.now();
  const trips = memberships.map((m) => {
    const t = m.trip;
    const dayCount =
      t.startDate && t.endDate
        ? Math.max(1, Math.round((t.endDate.getTime() - t.startDate.getTime()) / 86400000) + 1)
        : 1;
    const daysUntilStart = t.startDate
      ? Math.max(0, Math.ceil((t.startDate.getTime() - now) / 86400000))
      : null;

    return {
      id: t.id,
      name: t.name,
      route: t.stops.map((s) => s.name).join(' → ') || `${t.originName} → ${t.destinationName}`,
      originName: t.originName,
      destinationName: t.destinationName,
      dateRangeLabel: formatDateRange(t.startDate, t.endDate),
      dayCount,
      status: t.status,
      currency: normalizeCurrency(t.currency),
      coverImage: t.coverImage,
      daysUntilStart,
      members: t.members.map((mb) => ({
        name: mb.user.name,
        initials: getInitials(mb.user.name),
        avatarColor: mb.user.avatarColor,
      })),
    };
  });

  // Open trips from accepted friends that the user hasn't joined yet
  const friendships = await prisma.friendship.findMany({
    where: {
      status: 'accepted',
      OR: [{ userAId: user.id }, { userBId: user.id }],
    },
  });
  const friendIds = friendships.map((f) => (f.userAId === user.id ? f.userBId : f.userAId));
  const myTripIds = trips.map((t) => t.id);

  const openTripsRaw = friendIds.length
    ? await prisma.trip.findMany({
        where: {
          isOpen: true,
          status: { not: 'closed' },
          createdById: { in: friendIds },
          id: { notIn: myTripIds },
          createdBy: { openTripsVis: 'Friends only' },
        },
        include: {
          createdBy: { select: { name: true } },
          members: { select: { id: true } },
        },
        take: 3,
        orderBy: { startDate: 'asc' },
      })
    : [];

  const openTrips = openTripsRaw.map((t) => ({
    id: t.id,
    name: t.name,
    hostFirstName: t.createdBy.name.split(' ')[0],
    dateRangeLabel: formatDateRange(t.startDate, t.endDate),
    goingCount: t.members.length,
    coverImage: t.coverImage,
  }));

  const logs = myTripIds.length
    ? await prisma.auditLog.findMany({
        where: { tripId: { in: myTripIds } },
        include: { actor: { select: { name: true, avatarColor: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      })
    : [];

  const activity = logs.map((l) => ({
    id: l.id,
    actorInitials: getInitials(l.actor.name),
    actorColor: l.actor.avatarColor,
    text: l.summary,
    when: l.createdAt.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
  }));

  return (
    <AppShell active="dashboard" user={shellUser} unreadCount={unreadCount}>
      <DashboardClient
        firstName={user.name.split(' ')[0]}
        userInitials={shellUser.initials}
        userColor={shellUser.avatarColor}
        unreadCount={unreadCount}
        trips={trips}
        openTrips={openTrips}
        activity={activity}
      />
    </AppShell>
  );
}
