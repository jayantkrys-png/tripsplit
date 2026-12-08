import { prisma } from '@/lib/prisma';
import { AppShell } from '@/components/layout/AppShell';
import { MyTripsClient } from '@/components/trips/MyTripsClient';
import { computeBalances, formatDateRange, normalizeCurrency } from '@/lib/domain';
import { requirePageUser } from '@/lib/shell-data';

export default async function MyTripsPage() {
  const { user, shellUser, unreadCount } = await requirePageUser();

  const memberships = await prisma.tripMember.findMany({
    where: { userId: user.id },
    include: {
      trip: {
        include: {
          members: { select: { userId: true } },
          stops: {
            where: { deletedAt: null },
            orderBy: { position: 'asc' },
            select: { name: true },
          },
          expenses: {
            where: { deletedAt: null },
            include: { shares: true },
          },
        },
      },
    },
    orderBy: { trip: { startDate: 'asc' } },
  });

  const trips = memberships.map((m) => {
    const t = m.trip;
    const balances = computeBalances(
      t.expenses.map((e) => ({
        id: e.id,
        amountMinor: e.amountMinor,
        category: e.category,
        date: e.date,
        payerId: e.payerId,
        deletedAt: e.deletedAt,
        shares: e.shares.map((s) => ({ userId: s.userId, amountMinor: s.amountMinor })),
      })),
      t.members.map((x) => x.userId)
    );
    const myBal = balances.find((b) => b.userId === user.id);

    return {
      id: t.id,
      name: t.name,
      route: t.stops.map((s) => s.name).join(' → ') || `${t.originName} → ${t.destinationName}`,
      dateRangeLabel: formatDateRange(t.startDate, t.endDate),
      status: t.status,
      role: (m.role === 'admin' ? 'Admin' : 'Member') as 'Admin' | 'Member',
      isCreator: t.createdById === user.id,
      currency: normalizeCurrency(t.currency),
      expenseCount: t.expenses.length,
      myNetMinor: myBal?.netMinor ?? 0,
      coverImage: t.coverImage,
    };
  });

  return (
    <AppShell active="trips" user={shellUser} unreadCount={unreadCount}>
      <MyTripsClient initialTrips={trips} />
    </AppShell>
  );
}
