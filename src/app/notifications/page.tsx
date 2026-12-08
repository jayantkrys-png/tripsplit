import { AppShell } from '@/components/layout/AppShell';
import { NotificationsClient } from '@/components/notifications/NotificationsClient';
import { requirePageUser } from '@/lib/shell-data';

export default async function NotificationsPage() {
  const { shellUser, unreadCount } = await requirePageUser();

  return (
    <AppShell active="notifications" user={shellUser} unreadCount={unreadCount}>
      <NotificationsClient />
    </AppShell>
  );
}
