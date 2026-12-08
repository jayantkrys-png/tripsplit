'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';
import { PrimaryPill, SecondaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Toast } from '@/components/ui/Toast';

type CommunityTab = 'Open trips' | 'Friends' | 'Requests';

interface CommunityData {
  openTrips: Array<{
    id: string;
    name: string;
    route: string;
    dateRangeLabel: string;
    hostFirstName: string;
    hostInitials: string;
    hostColor: string;
    goingCount: number;
    requireApproval: boolean;
    coverImage: string;
    membershipState: 'joined' | 'pending' | 'none';
  }>;
  friends: Array<{
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
    note: string;
  }>;
  incomingFriendRequests: Array<{
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
    note: string;
  }>;
  sentFriendRequests: Array<{
    id: string;
    name: string;
  }>;
  myJoinRequests: Array<{
    id: string;
    tripId: string;
    tripName: string;
    hostLabel: string;
    status: string;
  }>;
}

export function CommunityClient({ initialTab = 'Open trips' }: { initialTab?: CommunityTab }) {
  const [tab, setTab] = useState<CommunityTab>(initialTab);
  const [data, setData] = useState<CommunityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToastState] = useState<string | null>(null);
  function setToast(msg: string | null) {
    setToastState(msg);
    if (msg) setTimeout(() => setToastState((cur) => (cur === msg ? null : cur)), 3200);
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/community', { cache: 'no-store' });
      if (!res.ok) throw new Error('Could not load community data.');
      const json = (await res.json()) as CommunityData;
      setData(json);
    } catch {
      setError('We lost the signal for a moment.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleJoinOpenTrip(tripId: string) {
    setBusyId(tripId);
    try {
      const res = await fetch(`/api/community/open-trips/${tripId}/join`, {
        method: 'POST',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(json.error ?? 'Could not join trip.');
        return;
      }
      setToast(
        json.status === 'joined'
          ? 'Joined the trip. Opening is ready.'
          : 'Join request sent to the trip admin.'
      );
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSendFriend(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch('/api/friends/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(json.error ?? 'Could not send friend request.');
        return;
      }
      setQuery('');
      setToast(`Friend request sent to ${json.targetName ?? 'user'}.`);
      await load();
    } finally {
      setSending(false);
    }
  }

  async function handleRespondFriend(
    friendshipId: string,
    action: 'accept' | 'decline' | 'cancel'
  ) {
    setBusyId(friendshipId);
    try {
      const res = await fetch('/api/friends/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendshipId, action }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setToast(json.error ?? 'Action failed.');
        return;
      }
      setToast(
        action === 'accept'
          ? 'Friend request accepted.'
          : action === 'cancel'
          ? 'Friend request cancelled.'
          : 'Friend request declined.'
      );
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const reqCount =
    (data?.incomingFriendRequests.length ?? 0) +
    (data?.myJoinRequests.filter((r) => r.status === 'pending').length ?? 0);

  return (
    <div className="max-w-[1200px] mx-auto px-[clamp(16px,4vw,44px)] pt-7 pb-16 flex flex-col gap-6 ts-reveal">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.2em] font-medium text-[#6E5A4C] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C28A5C]" />
            <span>Community</span>
          </div>
          <h1 className="text-[clamp(34px,3.8vw,52px)] leading-[1] tracking-[-0.045em] font-medium text-[#231510]">
            Friends and <em className="not-italic text-[#7B3A1D]">open trips.</em>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <SegmentedControl
            ariaLabel="Community sections"
            options={[
              { value: 'Open trips', label: 'Open trips' },
              { value: 'Friends', label: 'Friends' },
              { value: 'Requests', label: 'Requests', badge: reqCount > 0 ? reqCount : undefined },
            ]}
            value={tab}
            onChange={(v) => setTab(v as CommunityTab)}
          />
        </div>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-[300px] rounded-[28px] bg-[#FFFBF4] animate-pulse p-3"
            >
              <div className="h-[170px] rounded-[20px] bg-[#EFE5D8]" />
              <div className="mt-4 h-5 w-2/3 rounded bg-[#EFE5D8]" />
              <div className="mt-2 h-4 w-1/2 rounded bg-[#EFE5D8]" />
            </div>
          ))}
        </div>
      ) : error || !data ? (
        <div className="bg-[#FFFBF4] rounded-[28px] p-8 text-center flex flex-col items-center gap-4">
          <p className="text-[18px] font-medium text-[#231510]">
            {error ?? 'Could not load community.'}
          </p>
          <SecondaryPill type="button" onClick={load}>
            Try again
          </SecondaryPill>
        </div>
      ) : (
        <>
          {tab === 'Open trips' && (
            <section className="flex flex-col gap-5 ts-panel-swap">
              <div className="bg-[#F3EADF] rounded-[18px] px-4 py-3 text-[14px] text-[#4A372C]">
                Only your friends can see these trips. Public discovery isn&apos;t available.
              </div>
              {data.openTrips.length === 0 ? (
                <div className="bg-[#FFFBF4] rounded-[28px] p-10 text-center flex flex-col items-center gap-3">
                  <h2 className="text-[22px] font-medium text-[#231510]">
                    No open trips from friends yet.
                  </h2>
                  <p className="text-[15px] text-[#6E5A4C] max-w-[420px]">
                    Add friends in the Friends tab or create your own trip and mark it open.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.openTrips.map((t) => (
                    <article
                      key={t.id}
                      className="bg-[#FFFBF4] rounded-[28px] p-3 flex flex-col justify-between gap-4 ts-arch-card"
                    >
                      <div>
                        <div className="relative h-[185px] rounded-[20px] overflow-hidden ts-arch-wrap">
                          <img
                            src={t.coverImage}
                            alt={t.name}
                            className="w-full h-full object-cover ts-zoom-img"
                          />
                          <div
                            className="absolute bottom-2.5 left-2.5 right-2.5 px-3.5 py-2 rounded-[12px] text-[#FFF8EE] text-[12px] flex items-center justify-between gap-2"
                            style={{
                              backgroundColor: 'rgba(58,26,18,0.48)',
                              backdropFilter: 'blur(12px)',
                              border: '1px solid rgba(255,240,222,0.2)',
                            }}
                          >
                            <span className="truncate">{t.route}</span>
                            <span className="shrink-0">{t.goingCount} going</span>
                          </div>
                        </div>
                        <div className="px-2 pt-4 flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-[13px] text-[#6E5A4C]">
                            <Avatar
                              initials={t.hostInitials}
                              color={t.hostColor}
                              size="xs"
                            />
                            <span>
                              {t.hostFirstName}&apos;s trip · {t.dateRangeLabel}
                            </span>
                          </div>
                          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
                            {t.name}
                          </h2>
                          <span className="text-[13px] text-[#6E5A4C]">
                            {t.requireApproval
                              ? 'Admin approves requests'
                              : 'Friends can join directly'}
                          </span>
                        </div>
                      </div>
                      <div className="px-2 pb-2">
                        {t.membershipState === 'joined' ? (
                          <Link
                            href={`/trips/${t.id}`}
                            className="inline-flex items-center justify-center w-full min-h-[44px] rounded-full bg-[#EBDDCA] text-[#231510] text-[14px] font-medium hover:bg-[#E0CEB6] transition-colors"
                          >
                            Open trip
                          </Link>
                        ) : t.membershipState === 'pending' ? (
                          <button
                            type="button"
                            disabled
                            className="w-full min-h-[44px] rounded-full bg-[#EFE5D8] text-[#6E5A4C] text-[14px] font-medium cursor-not-allowed"
                          >
                            Request sent
                          </button>
                        ) : (
                          <PrimaryPill
                            type="button"
                            className="w-full justify-between"
                            busy={busyId === t.id}
                            onClick={() => handleJoinOpenTrip(t.id)}
                          >
                            {t.requireApproval ? 'Request to join' : 'Join trip'}
                          </PrimaryPill>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'Friends' && (
            <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)] gap-5 items-start ts-panel-swap">
              <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
                <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
                  Your friends ({data.friends.length})
                </h2>
                {data.friends.length === 0 ? (
                  <p className="text-[15px] text-[#6E5A4C]">
                    No friends added yet. Send a request using their email or @username.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EEE3D5]">
                    {data.friends.map((f) => (
                      <div
                        key={f.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar initials={f.initials} color={f.avatarColor} size="lg" />
                          <div className="min-w-0">
                            <div className="text-[15px] font-medium text-[#231510] truncate">
                              {f.name}
                            </div>
                            <div className="text-[13px] text-[#6E5A4C] truncate">{f.note}</div>
                          </div>
                        </div>
                        <Link
                          href="/trips"
                          className="inline-flex items-center min-h-[40px] px-4 rounded-full border border-[#D6C6B3] text-[13px] font-medium text-[#231510] hover:bg-[#F3EADF] shrink-0"
                        >
                          Invite to trip
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-5">
                <form
                  onSubmit={handleSendFriend}
                  className="bg-[#3B1A12] text-[#FFF8EE] rounded-[28px] p-6 flex flex-col gap-4"
                >
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.2em] text-[#E0B48A] block mb-1">
                      Connect
                    </span>
                    <h2 className="text-[22px] font-medium tracking-[-0.03em]">
                      Add a friend
                    </h2>
                  </div>
                  <p className="text-[14px] text-[#FFF8EE]/80">
                    Enter their TripSplit email or @username.
                  </p>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="aman@tripsplit.app or @aman"
                    aria-label="Friend email or username"
                    className="h-[50px] px-4 rounded-[14px] bg-[#2B120C] border border-[#5A2D1E] text-[#FFF8EE] placeholder:text-[#C5AE9B] text-[15px]"
                  />
                  <PrimaryPill type="submit" variant="cream" busy={sending}>
                    Send request
                  </PrimaryPill>
                </form>

                {data.sentFriendRequests.length > 0 && (
                  <div className="bg-[#FFFBF4] rounded-[26px] p-5 flex flex-col gap-3">
                    <h3 className="text-[17px] font-medium text-[#231510]">Sent requests</h3>
                    {data.sentFriendRequests.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 text-[14px]"
                      >
                        <span className="text-[#231510]">{s.name}</span>
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() => handleRespondFriend(s.id, 'cancel')}
                          className="min-h-[36px] px-3 rounded-full border border-[#D6C6B3] text-[13px] text-[#6E5A4C] hover:text-[#231510] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === 'Requests' && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 ts-panel-swap">
              <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
                <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
                  Incoming friend requests
                </h2>
                {data.incomingFriendRequests.length === 0 ? (
                  <p className="text-[15px] text-[#6E5A4C]">No pending friend requests.</p>
                ) : (
                  <div className="divide-y divide-[#EEE3D5]">
                    {data.incomingFriendRequests.map((r) => (
                      <div
                        key={r.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar initials={r.initials} color={r.avatarColor} size="md" />
                          <div className="min-w-0">
                            <div className="text-[15px] font-medium text-[#231510]">{r.name}</div>
                            <div className="text-[13px] text-[#6E5A4C]">{r.note}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <SecondaryPill
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleRespondFriend(r.id, 'decline')}
                          >
                            Decline
                          </SecondaryPill>
                          <PrimaryPill
                            type="button"
                            busy={busyId === r.id}
                            onClick={() => handleRespondFriend(r.id, 'accept')}
                          >
                            Accept
                          </PrimaryPill>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
                <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
                  Your join requests
                </h2>
                {data.myJoinRequests.length === 0 ? (
                  <p className="text-[15px] text-[#6E5A4C]">
                    You haven&apos;t requested to join any open trips yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EEE3D5]">
                    {data.myJoinRequests.map((jr) => (
                      <div
                        key={jr.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-[15px] font-medium text-[#231510]">
                            {jr.tripName}
                          </div>
                          <div className="text-[13px] text-[#6E5A4C]">{jr.hostLabel}</div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[12px] font-medium capitalize ${
                            jr.status === 'approved'
                              ? 'bg-[#E6EADF] text-[#2F5E44]'
                              : jr.status === 'declined'
                              ? 'bg-[#F2DCCB] text-[#5A2410]'
                              : 'bg-[#EFE5D8] text-[#4A372C]'
                          }`}
                        >
                          {jr.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      <Toast message={toast} />
    </div>
  );
}
