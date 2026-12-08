'use client';

import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';

export type NavSection = 'dashboard' | 'trips' | 'community' | 'notifications' | 'settings';

interface AppShellProps {
  active: NavSection;
  user: {
    name: string;
    initials: string;
    avatarColor: string;
    isDemo: boolean;
  };
  unreadCount?: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  key: NavSection;
  label: string;
  short: string;
  href: string;
  icon: string;
  group: 'main' | 'account';
}> = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    short: 'Home',
    href: '/dashboard',
    icon: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z',
    group: 'main',
  },
  {
    key: 'trips',
    label: 'My Trips',
    short: 'Trips',
    href: '/trips',
    icon: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2',
    group: 'main',
  },
  {
    key: 'community',
    label: 'Community',
    short: 'Friends',
    href: '/community',
    icon: 'M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.15a3.5 3.5 0 0 1 0 6.7',
    group: 'main',
  },
  {
    key: 'notifications',
    label: 'Notifications',
    short: 'Alerts',
    href: '/notifications',
    icon: 'M18 9.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15.5 18 9.5ZM10.3 20a2 2 0 0 0 3.4 0',
    group: 'main',
  },
  {
    key: 'settings',
    label: 'Profile & Settings',
    short: 'Profile',
    href: '/settings',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20a7.5 7.5 0 0 1 15 0',
    group: 'account',
  },
];

export function AppShell({ active, user, unreadCount = 0, children }: AppShellProps) {
  const mainItems = NAV_ITEMS.filter((i) => i.group === 'main');
  const accountItems = NAV_ITEMS.filter((i) => i.group === 'account');

  return (
    <div className="min-h-screen bg-[#F5EEE4] text-[#231510]">
      {/* Desktop sidebar (>=900px) */}
      <aside
        aria-label="Sidebar navigation"
        className="hidden min-[900px]:flex fixed left-0 top-0 bottom-0 w-[248px] z-20 bg-[#F5EEE4] border-r border-[#E6D9C8] px-4 pt-7 pb-5 flex-col gap-8"
      >
        <Link
          href="/"
          className="text-[19px] tracking-[0.3em] font-medium text-[#7B3A1D] px-3 py-1.5"
        >
          TRIPSPLIT
        </Link>

        <nav aria-label="Workspace" className="flex flex-col gap-1">
          <span className="text-[11px] tracking-[0.2em] uppercase text-[#6E5A4C] px-3 pb-2.5">
            Workspace
          </span>
          {mainItems.map((item) => {
            const on = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? 'page' : undefined}
                className={`flex items-center gap-3 h-[44px] px-3 rounded-[14px] text-[15px] transition-colors duration-200 ${
                  on
                    ? 'bg-[#EBDDCA] text-[#231510] font-medium'
                    : 'text-[#5E4B3E] hover:bg-[#EBDDCA]/65 hover:text-[#231510]'
                }`}
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={item.icon} />
                </svg>
                <span>{item.label}</span>
                {item.key === 'notifications' && unreadCount > 0 && (
                  <span className="ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#7B3A1D] text-[#FFF8EE] text-[12px] grid place-items-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          <span className="text-[11px] tracking-[0.2em] uppercase text-[#6E5A4C] px-3 pt-6 pb-2.5">
            Account
          </span>
          {accountItems.map((item) => {
            const on = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? 'page' : undefined}
                className={`flex items-center gap-3 h-[44px] px-3 rounded-[14px] text-[15px] transition-colors duration-200 ${
                  on
                    ? 'bg-[#EBDDCA] text-[#231510] font-medium'
                    : 'text-[#5E4B3E] hover:bg-[#EBDDCA]/65 hover:text-[#231510]'
                }`}
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={item.icon} />
                </svg>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-2.5">
          <Link
            href="/how-it-works"
            className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#6E5A4C] hover:text-[#231510]"
          >
            <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
            <span>How splitting works</span>
          </Link>
          <Link
            href="/settings"
            className="flex items-center gap-3 p-3 rounded-[18px] bg-[#FFFBF4] hover:bg-[#FFF8EE] transition-colors"
          >
            <Avatar initials={user.initials} color={user.avatarColor} size="md" />
            <div className="flex flex-col min-w-0">
              <span className="text-[14px] font-medium text-[#231510] truncate">{user.name}</span>
              <span className="text-[12px] text-[#6E5A4C] truncate">
                {user.isDemo ? 'Guest demo' : 'Member account'}
              </span>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile floating bottom tab bar (<900px) */}
      <nav
        aria-label="Bottom navigation"
        className="min-[900px]:hidden fixed left-3 right-3 bottom-3 z-40 h-[68px] rounded-[24px] bg-[#FFFBF4]/94 backdrop-blur-[14px] border border-[#E6D9C8] grid grid-cols-5"
        style={{ boxShadow: '0 20px 40px -24px rgba(35, 21, 16, 0.4)' }}
      >
        {NAV_ITEMS.map((item) => {
          const on = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={on ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] min-h-[44px] ${
                on ? 'text-[#231510] font-medium' : 'text-[#5E4B3E]'
              }`}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={item.icon} />
              </svg>
              <span>{item.short}</span>
              {item.key === 'notifications' && unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} unread notifications`}
                  className="absolute top-2.5 left-[calc(50%+7px)] w-2 h-2 rounded-full bg-[#7B3A1D]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Main Content */}
      <main
        id="main-content"
        className="min-[900px]:ml-[248px] px-4 sm:px-8 lg:px-14 pt-8 pb-[calc(36px+var(--ts-navb,0px))] min-w-0"
      >
        <div className="max-w-[1200px] mx-auto">{children}</div>
      </main>
    </div>
  );
}
