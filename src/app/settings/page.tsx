import { AppShell } from '@/components/layout/AppShell';
import { SettingsClient } from '@/components/settings/SettingsClient';
import { requirePageUser } from '@/lib/shell-data';

export default async function SettingsPage() {
  const { user, shellUser, unreadCount } = await requirePageUser();

  return (
    <AppShell active="settings" user={shellUser} unreadCount={unreadCount}>
      <SettingsClient initialUser={user} />
    </AppShell>
  );
}
