'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SecondaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Toast } from '@/components/ui/Toast';

interface NotificationItem {
  id: string;
  type: string;
  tripId: string | null;
  tripName: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  readAt: string | null;
  createdAt: string;
}

const TYPE_STYLE: Record<string, { bg: string; fg: string; glyph: string }> = {
  expense: { bg: '#F2DCCB', fg: '#7B3A1D', glyph: '₹' },
  route: { bg: '#E6EADF', fg: '#2F5E44', glyph: '⇄' },
  join: { bg: '#F5E6D3', fg: '#8B5A2B', glyph: '+' },
  friend: { bg: '#EFE5D8', fg: '#4A372C', glyph: '☺' },
  settlement: { bg: '#E3E7DC', fg: '#3F7A5A', glyph: '✓' },
};

function formatRelTime(iso: string): string {
  const dt = new Date(iso);
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function NotificationsClient() {
  const [filter, setFilter] = useState<'All' | 'Unread'>('All');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToastState] = useState<string | null>(null);
  function setToast(msg: string | null) {
    setToastState(msg);
    if (msg) setTimeout(() => setToastState((cur) => (cur === msg ? null : cur)), 3200);
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed');
      const json = (await res.json()) as { notifications: NotificationItem[] };
      setItems(json.notifications);
    } catch {
      setError('Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function markRead(id?: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { id } : {}),
      });
      if (!res.ok) {
        setToast('Could not update notifications.');
        return;
      }
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((n) => (id && n.id !== id ? n : { ...n, readAt: n.readAt ?? now }))
      );
      if (!id) setToast('All notifications marked read.');
    } finally {
      setBusy(false);
    }
  }

  const visible = filter === 'Unread' ? items.filter((i) => i.readAt === null) : items;
  const unreadCount = items.filter((i) => i.readAt === null).length;

  const todayCutoff = Date.now() - 86400000;
  const todayItems = visible.filter((i) => new Date(i.createdAt).getTime() >= todayCutoff);
  const earlierItems = visible.filter((i) => new Date(i.createdAt).getTime() < todayCutoff);

  function renderGroup(title: string, list: NotificationItem[]) {
    if (list.length === 0) return null;
    return (
      <section className="flex flex-col gap-3">
        <h2 className="text-[12px] uppercase tracking-[0.2em] font-medium text-[#6E5A4C] px-1">
          {title}
        </h2>
        <div className="bg-[#FFFBF4] rounded-[26px] divide-y divide-[#EEE3D5] overflow-hidden">
          {list.map((n) => {
            const st = TYPE_STYLE[n.type] ?? { bg: '#EFE5D8', fg: '#4A372C', glyph: '•' };
            const unread = n.readAt === null;
            return (
              <div
                key={n.id}
                className={`p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                  unread ? 'bg-[#FBF3E8]' : ''
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span
                    className="w-10 h-10 rounded-[14px] grid place-items-center text-[16px] font-medium shrink-0"
                    style={{ backgroundColor: st.bg, color: st.fg }}
                    aria-hidden="true"
                  >
                    {st.glyph}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-[15px] text-[#231510] leading-[1.45] ${
                        unread ? 'font-medium' : 'font-normal'
                      }`}
                    >
                      {n.text}
                    </p>
                    <p className="text-[13px] text-[#6E5A4C] mt-0.5">
                      {n.tripName} · {formatRelTime(n.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {unread && (
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-[#7B3A1D]"
                      aria-label="Unread"
                    />
                  )}
                  <Link
                    href={n.ctaHref}
                    onClick={() => {
                      if (unread) void markRead(n.id);
                    }}
                    className="inline-flex items-center min-h-[40px] px-4 rounded-full border border-[#D6C6B3] text-[13px] font-medium text-[#231510] hover:bg-[#F3EADF] transition-colors"
                  >
                    {n.ctaLabel}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-[clamp(16px,4vw,44px)] pt-7 pb-16 flex flex-col gap-6 ts-reveal">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.2em] font-medium text-[#6E5A4C] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C28A5C]" />
            <span>Notifications</span>
          </div>
          <h1 className="text-[clamp(34px,3.8vw,52px)] leading-[1] tracking-[-0.045em] font-medium text-[#231510]">
            Stay in <em className="not-italic text-[#7B3A1D]">sync.</em>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel="Filter notifications"
            options={[
              { value: 'All', label: 'All' },
              { value: 'Unread', label: 'Unread', badge: unreadCount > 0 ? unreadCount : undefined },
            ]}
            value={filter}
            onChange={(v) => setFilter(v as 'All' | 'Unread')}
          />
          {unreadCount > 0 && (
            <SecondaryPill type="button" disabled={busy} onClick={() => markRead()}>
              Mark all read
            </SecondaryPill>
          )}
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-[78px] rounded-[22px] bg-[#FFFBF4] animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-[#FFFBF4] rounded-[28px] p-8 text-center flex flex-col items-center gap-4">
          <p className="text-[17px] font-medium text-[#231510]">{error}</p>
          <SecondaryPill type="button" onClick={load}>
            Try again
          </SecondaryPill>
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-[#FFFBF4] rounded-[28px] p-10 text-center flex flex-col items-center gap-2">
          <h2 className="text-[22px] font-medium text-[#231510]">
            {filter === 'Unread'
              ? "No unread notifications. You're all caught up."
              : 'No notifications yet.'}
          </h2>
          <p className="text-[15px] text-[#6E5A4C]">
            Updates about expenses, route changes, and join requests appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {renderGroup('Today', todayItems)}
          {renderGroup('This week', earlierItems)}
        </div>
      )}

      <p className="text-[13px] text-[#6E5A4C] px-1">
        In-app notifications only for now. Email and push notifications are planned for later.
      </p>

      <Toast message={toast} />
    </div>
  );
}
