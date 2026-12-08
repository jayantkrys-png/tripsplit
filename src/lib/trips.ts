import { prisma } from './prisma';
import {
  computeAnalytics,
  computeBalances,
  computeSettlement,
  formatDateRange,
  normalizeCurrency,
} from './domain';
import { getInitials } from './auth';

export interface WorkspacePayload {
  trip: {
    id: string;
    name: string;
    originName: string;
    destinationName: string;
    startDate: string | null;
    endDate: string | null;
    dateRangeLabel: string;
    dayCount: number;
    currency: string;
    status: string;
    createdById: string;
    creatorFirstName: string;
    membersCanInvite: boolean;
    requireApproval: boolean;
    isOpen: boolean;
    joinCode: string;
    inviteSlug: string;
    closedAt: string | null;
    travelPref: string;
    coverImage: string;
    version: number;
  };
  currentUser: {
    id: string;
    name: string;
    role: 'admin' | 'member';
  };
  members: Array<{
    userId: string;
    name: string;
    firstName: string;
    initials: string;
    avatarColor: string;
    role: 'admin' | 'member';
    joinedAt: string;
    leftAt: string | null;
  }>;
  stops: Array<{
    id: string;
    position: number;
    name: string;
    arriveAt: string | null;
    departAt: string | null;
    stayLabel: string;
    notes: string;
    imageUrl: string;
    version: number;
    activities: Array<{ id: string; label: string }>;
  }>;
  legs: Array<{
    id: string;
    fromStopId: string;
    toStopId: string;
    mode: string | null;
    distanceKm: number;
    version: number;
  }>;
  expenses: Array<{
    id: string;
    title: string;
    amountMinor: number;
    category: string;
    date: string;
    payerId: string;
    splitType: 'equal' | 'exact';
    isFixed: boolean;
    hasAdminOverride: boolean;
    version: number;
    deletedAt: string | null;
    shares: Array<{
      userId: string;
      amountMinor: number;
      adminOverride: boolean;
    }>;
  }>;
  balances: Array<{
    userId: string;
    paidMinor: number;
    consumedMinor: number;
    netMinor: number;
  }>;
  transfersPreview: Array<{
    fromUserId: string;
    toUserId: string;
    amountMinor: number;
  }>;
  joinRequests: Array<{
    id: string;
    userId: string;
    name: string;
    initials: string;
    avatarColor: string;
    note: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    summary: string;
    createdAt: string;
    actorId: string;
  }>;
}

export async function getTripWorkspaceData(
  tripId: string,
  userId: string
): Promise<WorkspacePayload | null> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      createdBy: { select: { id: true, name: true } },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarColor: true,
            },
          },
        },
        orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }],
      },
      stops: {
        where: { deletedAt: null },
        include: { activities: true },
        orderBy: { position: 'asc' },
      },
      legs: true,
      expenses: {
        include: { shares: true },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      },
      joinRequests: {
        where: { status: 'pending' },
        include: {
          user: { select: { id: true, name: true, avatarColor: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      auditLogs: {
        orderBy: { createdAt: 'desc' },
        take: 25,
      },
    },
  });

  if (!trip) return null;
  const currentMembership = trip.members.find((m) => m.userId === userId);
  if (!currentMembership) return null;

  const memberIds = trip.members.map((m) => m.userId);
  const balances = computeBalances(
    trip.expenses.map((e) => ({
      id: e.id,
      amountMinor: e.amountMinor,
      category: e.category,
      date: e.date,
      payerId: e.payerId,
      deletedAt: e.deletedAt,
      shares: e.shares.map((s) => ({ userId: s.userId, amountMinor: s.amountMinor })),
    })),
    memberIds
  );

  const transfersPreview = computeSettlement(balances);

  const dayCount =
    trip.startDate && trip.endDate
      ? Math.max(
          1,
          Math.round((trip.endDate.getTime() - trip.startDate.getTime()) / 86400000) + 1
        )
      : 1;

  return {
    trip: {
      id: trip.id,
      name: trip.name,
      originName: trip.originName,
      destinationName: trip.destinationName,
      startDate: trip.startDate ? trip.startDate.toISOString() : null,
      endDate: trip.endDate ? trip.endDate.toISOString() : null,
      dateRangeLabel: formatDateRange(trip.startDate, trip.endDate),
      dayCount,
      currency: normalizeCurrency(trip.currency),
      status: trip.status,
      createdById: trip.createdById,
      creatorFirstName: trip.createdBy.name.split(' ')[0],
      membersCanInvite: trip.membersCanInvite,
      requireApproval: trip.requireApproval,
      isOpen: trip.isOpen,
      joinCode: trip.joinCode,
      inviteSlug: trip.inviteSlug,
      closedAt: trip.closedAt ? trip.closedAt.toISOString() : null,
      travelPref: trip.travelPref ?? 'Balanced',
      coverImage: trip.coverImage,
      version: trip.version,
    },
    currentUser: {
      id: userId,
      name: currentMembership.user.name,
      role: currentMembership.role === 'admin' ? 'admin' : 'member',
    },
    members: trip.members.map((m) => ({
      userId: m.userId,
      name: m.user.name,
      firstName: m.user.name.split(' ')[0],
      initials: getInitials(m.user.name),
      avatarColor: m.user.avatarColor,
      role: m.role === 'admin' ? 'admin' : 'member',
      joinedAt: m.joinedAt.toISOString(),
      leftAt: m.leftAt ? m.leftAt.toISOString() : null,
    })),
    stops: trip.stops.map((s) => ({
      id: s.id,
      position: s.position,
      name: s.name,
      arriveAt: s.arriveAt,
      departAt: s.departAt,
      stayLabel: s.stayLabel,
      notes: s.notes,
      imageUrl: s.imageUrl,
      version: s.version,
      activities: s.activities.map((a) => ({ id: a.id, label: a.label })),
    })),
    legs: trip.legs.map((l) => ({
      id: l.id,
      fromStopId: l.fromStopId,
      toStopId: l.toStopId,
      mode: l.mode,
      distanceKm: l.distanceKm,
      version: l.version,
    })),
    expenses: trip.expenses.map((e) => ({
      id: e.id,
      title: e.title,
      amountMinor: e.amountMinor,
      category: e.category,
      date: e.date.toISOString(),
      payerId: e.payerId,
      splitType: e.splitType === 'exact' ? 'exact' : 'equal',
      isFixed: e.isFixed,
      hasAdminOverride: e.hasAdminOverride,
      version: e.version,
      deletedAt: e.deletedAt ? e.deletedAt.toISOString() : null,
      shares: e.shares.map((sh) => ({
        userId: sh.userId,
        amountMinor: sh.amountMinor,
        adminOverride: sh.adminOverride,
      })),
    })),
    balances,
    transfersPreview,
    joinRequests:
      currentMembership.role === 'admin'
        ? trip.joinRequests.map((jr) => ({
            id: jr.id,
            userId: jr.userId,
            name: jr.user.name,
            initials: getInitials(jr.user.name),
            avatarColor: jr.user.avatarColor,
            note: jr.note,
            createdAt: jr.createdAt.toISOString(),
          }))
        : [],
    auditLogs: trip.auditLogs.map((al) => ({
      id: al.id,
      summary: al.summary,
      createdAt: al.createdAt.toISOString(),
      actorId: al.actorId,
    })),
  };
}

export async function getTripSettlementData(tripId: string, userId: string) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      createdBy: { select: { id: true, name: true } },
      members: {
        include: {
          user: {
            select: { id: true, name: true, avatarColor: true, upiId: true },
          },
        },
        orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }],
      },
      stops: { where: { deletedAt: null }, orderBy: { position: 'asc' } },
      expenses: { include: { shares: true } },
      transfers: true,
    },
  });

  if (!trip) return null;
  const membership = trip.members.find((m) => m.userId === userId);
  if (!membership) return null;

  const memberIds = trip.members.map((m) => m.userId);
  const expenseRecords = trip.expenses.map((e) => ({
    id: e.id,
    amountMinor: e.amountMinor,
    category: e.category,
    date: e.date,
    payerId: e.payerId,
    deletedAt: e.deletedAt,
    shares: e.shares.map((s) => ({ userId: s.userId, amountMinor: s.amountMinor })),
  }));

  const balances = computeBalances(expenseRecords, memberIds);
  const analytics = computeAnalytics(expenseRecords, trip.startDate, trip.endDate);
  const computedTransfers = computeSettlement(balances);

  // Use persisted transfers if closed, otherwise fallback to computed preview
  const transfers =
    trip.transfers.length > 0
      ? trip.transfers.map((t) => ({
          id: t.id,
          fromUserId: t.fromUserId,
          toUserId: t.toUserId,
          amountMinor: t.amountMinor,
          paidAt: t.paidAt ? t.paidAt.toISOString() : null,
        }))
      : computedTransfers.map((t, idx) => ({
          id: `preview_${idx}`,
          fromUserId: t.fromUserId,
          toUserId: t.toUserId,
          amountMinor: t.amountMinor,
          paidAt: null,
        }));

  // Expose UPI ID only to people who owe that creditor
  const owedByMeToIds = new Set(
    transfers.filter((t) => t.fromUserId === userId).map((t) => t.toUserId)
  );

  return {
    trip: {
      id: trip.id,
      name: trip.name,
      currency: normalizeCurrency(trip.currency),
      status: trip.status,
      closedAt: trip.closedAt ? trip.closedAt.toISOString() : null,
      creatorFirstName: trip.createdBy.name.split(' ')[0],
      stopCount: trip.stops.length,
      memberCount: trip.members.length,
      coverImage: trip.coverImage,
    },
    currentUser: {
      id: userId,
      role: membership.role === 'admin' ? 'admin' : 'member',
    },
    members: trip.members.map((m) => ({
      userId: m.userId,
      name: m.user.name,
      firstName: m.user.name.split(' ')[0],
      initials: getInitials(m.user.name),
      avatarColor: m.user.avatarColor,
      upiId: owedByMeToIds.has(m.userId) ? m.user.upiId : null,
    })),
    balances,
    transfers,
    analytics,
  };
}
