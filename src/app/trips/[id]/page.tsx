import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import {
  TripWorkspaceClient,
  type WorkspaceTab,
} from '@/components/workspace/TripWorkspaceClient';
import { requirePageUser } from '@/lib/shell-data';
import { getTripWorkspaceData } from '@/lib/trips';

const VALID_TABS: WorkspaceTab[] = ['Overview', 'Itinerary', 'Expenses', 'Members'];

export default async function TripWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { user, shellUser, unreadCount } = await requirePageUser();
  const { id } = await params;
  const sp = await searchParams;

  const data = await getTripWorkspaceData(id, user.id);
  if (!data) {
    notFound();
  }

  const initialTab = VALID_TABS.includes(sp.tab as WorkspaceTab)
    ? (sp.tab as WorkspaceTab)
    : 'Overview';

  return (
    <AppShell active="trips" user={shellUser} unreadCount={unreadCount}>
      <TripWorkspaceClient initialData={data} initialTab={initialTab} />
    </AppShell>
  );
}
