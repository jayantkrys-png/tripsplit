import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { SettlementClient } from '@/components/workspace/SettlementClient';
import { requirePageUser } from '@/lib/shell-data';
import { getTripSettlementData } from '@/lib/trips';

export default async function TripSettlementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, shellUser, unreadCount } = await requirePageUser();
  const { id } = await params;

  const data = await getTripSettlementData(id, user.id);
  if (!data) {
    notFound();
  }

  return (
    <AppShell active="trips" user={shellUser} unreadCount={unreadCount}>
      <SettlementClient initialData={data} />
    </AppShell>
  );
}
