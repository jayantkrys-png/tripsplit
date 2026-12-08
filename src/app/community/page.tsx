import { AppShell } from '@/components/layout/AppShell';
import { CommunityClient } from '@/components/community/CommunityClient';
import { requirePageUser } from '@/lib/shell-data';

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { shellUser, unreadCount } = await requirePageUser();
  const sp = await searchParams;
  const initialTab =
    sp.tab === 'Friends' || sp.tab === 'Requests' ? sp.tab : 'Open trips';

  return (
    <AppShell active="community" user={shellUser} unreadCount={unreadCount}>
      <CommunityClient initialTab={initialTab} />
    </AppShell>
  );
}
