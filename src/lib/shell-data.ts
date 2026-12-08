import { redirect } from 'next/navigation';
import { prisma } from './prisma';
import { getInitials, getSessionUser } from './auth';

export async function requirePageUser() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/auth?mode=login');
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return {
    user,
    shellUser: {
      name: user.name,
      initials: getInitials(user.name),
      avatarColor: user.avatarColor,
      isDemo: user.isDemo,
    },
    unreadCount,
  };
}
