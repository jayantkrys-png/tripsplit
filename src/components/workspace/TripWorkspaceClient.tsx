'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AvatarStack } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Dialog';
import { PrimaryPill, SecondaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Toast } from '@/components/ui/Toast';
import { OverviewTab } from './OverviewTab';
import { ItineraryTab } from './ItineraryTab';
import { ExpensesTab } from './ExpensesTab';
import { MembersTab } from './MembersTab';
import { formatMinor, type CurrencyCode } from '@/lib/domain';
import type { WorkspacePayload } from '@/lib/trips';

export type WorkspaceTab = 'Overview' | 'Itinerary' | 'Expenses' | 'Members';

const STATUS_DOT: Record<string, string> = {
  upcoming: '#7B3A1D',
  planning: '#C28A5C',
  draft: '#9A8B7E',
  ongoing: '#3F7A5A',
  closed: '#6F7F5E',
};

interface TripWorkspaceClientProps {
  initialData: WorkspacePayload;
  initialTab?: WorkspaceTab;
}

export function TripWorkspaceClient({
  initialData,
  initialTab = 'Overview',
}: TripWorkspaceClientProps) {
  const router = useRouter();
  const [data, setData] = useState<WorkspacePayload>(initialData);
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [toast, setToast] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  const isAdmin = data.currentUser.role === 'admin';
  const isClosed = data.trip.status === 'closed';
  const canInvite = isAdmin || data.trip.membersCanInvite;
  const currency = data.trip.currency as CurrencyCode;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/trips/${data.trip.id}`, { cache: 'no-store' });
    if (res.ok) {
      const next = (await res.json()) as WorkspacePayload;
      setData(next);
    }
  }, [data.trip.id]);

  function handleTabChange(next: string) {
    const t = next as WorkspaceTab;
    setTab(t);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', t);
      window.history.replaceState({}, '', url.toString());
    }
  }

  async function handleCloseTrip() {
    if (!isAdmin || isClosed || closing) return;
    setClosing(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/close`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error ?? 'Could not close trip.');
        return;
      }
      setCloseOpen(false);
      router.push(`/trips/${data.trip.id}/settlement`);
      router.refresh();
    } finally {
      setClosing(false);
    }
  }

  const routeStr =
    data.stops.map((s) => s.name).join(' → ') ||
    `${data.trip.originName} → ${data.trip.destinationName}`;

  const words = data.trip.name.trim().split(/\s+/);
  const leadWords = words.length > 1 ? words.slice(0, -1).join(' ') + ' ' : '';
  const lastWord = words[words.length - 1] ?? data.trip.name;

  const liveTotalMinor = data.expenses
    .filter((e) => e.deletedAt === null)
    .reduce((sum, e) => sum + e.amountMinor, 0);

  const inviteLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth?mode=join&code=${data.trip.joinCode}`
      : `/auth?mode=join&code=${data.trip.joinCode}`;

  return (
    <div className="max-w-[1200px] mx-auto px-[clamp(16px,4vw,44px)] pt-7 pb-16 flex flex-col gap-6 ts-reveal">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] text-[#6E5A4C]">
        <Link href="/trips" className="hover:text-[#7B3A1D]">
          My Trips
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#231510] font-medium truncate">{data.trip.name}</span>
      </nav>

      {/* Closed banner */}
      {isClosed && (
        <div className="bg-[#E6EADF] border border-[#C6D2BA] rounded-[20px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[14px] text-[#2F5E44]">
            <span className="w-2 h-2 rounded-full bg-[#3F7A5A]" />
            <span>This trip is closed. Expenses and route edits are locked.</span>
          </div>
          <Link
            href={`/trips/${data.trip.id}/settlement`}
            className="text-[14px] font-medium text-[#2F5E44] underline underline-offset-4 hover:text-[#231510]"
          >
            View settlement
          </Link>
        </div>
      )}

      {/* Shared workspace header card */}
      <section className="bg-[#FFFBF4] rounded-[30px] p-3 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-5 items-stretch">
        <div className="relative min-h-[210px] rounded-[22px] overflow-hidden ts-arch-wrap">
          <img
            src={data.trip.coverImage}
            alt={data.trip.name}
            className="w-full h-full object-cover min-h-[210px]"
          />
          <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFBF4]/95 text-[11px] font-medium uppercase tracking-[0.14em] text-[#231510]">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: STATUS_DOT[data.trip.status] ?? '#9A8B7E' }}
            />
            {data.trip.status}
          </span>
          <div
            className="absolute bottom-3 left-3 right-3 px-4 py-2.5 rounded-[14px] text-[#FFF8EE] text-[13px] truncate"
            style={{
              backgroundColor: 'rgba(58,26,18,0.42)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255,240,222,0.2)',
            }}
          >
            {routeStr}
          </div>
        </div>

        <div className="p-3 sm:p-4 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFE5D8] text-[12px] font-medium text-[#4A372C]">
                {data.currentUser.role === 'admin' ? 'Trip admin' : 'Trip member'}
              </span>
              <span className="text-[13px] text-[#6E5A4C]">{data.trip.currency}</span>
            </div>
            <h1 className="text-[clamp(30px,3.6vw,46px)] leading-[1.02] tracking-[-0.045em] font-medium text-[#231510]">
              {leadWords}
              <em className="not-italic text-[#7B3A1D]">{lastWord}</em>
            </h1>
            <p className="mt-2.5 text-[15px] text-[#6E5A4C]">
              {data.trip.dateRangeLabel} · {data.trip.dayCount}{' '}
              {data.trip.dayCount === 1 ? 'day' : 'days'} · Created by {data.trip.creatorFirstName}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EEE3D5]">
            <div className="flex items-center gap-3">
              <AvatarStack
                people={data.members.map((m) => ({
                  name: m.name,
                  initials: m.initials,
                  avatarColor: m.avatarColor,
                }))}
              />
              <span className="text-[13px] text-[#6E5A4C]">
                {data.members.length} {data.members.length === 1 ? 'person' : 'people'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {canInvite && !isClosed && (
                <SecondaryPill type="button" onClick={() => setInviteOpen(true)}>
                  Invite
                </SecondaryPill>
              )}
              {isClosed ? (
                <PrimaryPill
                  type="button"
                  onClick={() => router.push(`/trips/${data.trip.id}/settlement`)}
                >
                  Open settlement
                </PrimaryPill>
              ) : (
                isAdmin && (
                  <PrimaryPill type="button" onClick={() => setCloseOpen(true)}>
                    Close &amp; settle
                  </PrimaryPill>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Workspace tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <SegmentedControl
          ariaLabel="Trip workspace sections"
          options={[
            { value: 'Overview', label: 'Overview' },
            { value: 'Itinerary', label: 'Itinerary' },
            { value: 'Expenses', label: 'Expenses' },
            { value: 'Members', label: 'Members' },
          ]}
          value={tab}
          onChange={handleTabChange}
        />
      </div>

      {/* Tab panels */}
      <div role="region" aria-label={`${tab} panel`}>
        {tab === 'Overview' && (
          <OverviewTab
            data={data}
            onGoTab={(next) => handleTabChange(next)}
          />
        )}
        {tab === 'Itinerary' && (
          <ItineraryTab data={data} onRefresh={refresh} onToast={showToast} />
        )}
        {tab === 'Expenses' && (
          <ExpensesTab data={data} onRefresh={refresh} onToast={showToast} />
        )}
        {tab === 'Members' && (
          <MembersTab data={data} onRefresh={refresh} onToast={showToast} />
        )}
      </div>

      {/* Invite modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        titleId="invite-modal-title"
        maxWidthClass="max-w-[520px]"
      >
        <div className="flex flex-col gap-4">
          <h2 id="invite-modal-title" className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Invite people to this trip
          </h2>
          <p className="text-[14px] text-[#6E5A4C]">
            Share this link or join code. TripSplit records each person&apos;s join time so earlier expenses stay protected.
          </p>
          <div className="bg-[#3B1A12] text-[#FFF8EE] rounded-[22px] p-5 flex flex-col gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#E0B48A]">
                Invite link
              </span>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  readOnly
                  aria-label="Invite link"
                  value={inviteLink}
                  className="flex-1 min-w-0 h-[44px] px-3.5 rounded-[12px] bg-[#2B120C] text-[#FFF8EE] text-[13px] border border-[#5A2D1E]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(inviteLink);
                    } catch {
                      // ignore clipboard restrictions
                    }
                    setCopiedInvite(true);
                    setTimeout(() => setCopiedInvite(false), 1800);
                  }}
                  className="h-[44px] px-4 rounded-full bg-[#FFF8EE] text-[#3B1A12] text-[13px] font-medium cursor-pointer"
                >
                  {copiedInvite ? 'Copied' : 'Copy link'}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#5A2D1E]">
              <div>
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#E0B48A] block">
                  Join code
                </span>
                <span className="text-[24px] tracking-[0.2em] font-medium">
                  {data.trip.joinCode}
                </span>
              </div>
              <Link
                href={`/auth?mode=join&code=${data.trip.joinCode}`}
                className="text-[13px] text-[#E0B48A] underline underline-offset-4 hover:text-[#FFF8EE]"
              >
                Preview what invitees see →
              </Link>
            </div>
          </div>
          <div className="flex justify-end">
            <SecondaryPill type="button" onClick={() => setInviteOpen(false)}>
              Done
            </SecondaryPill>
          </div>
        </div>
      </Modal>

      {/* Close & settle modal */}
      <Modal
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        titleId="close-trip-modal-title"
        maxWidthClass="max-w-[500px]"
      >
        <div className="flex flex-col gap-4">
          <h2 id="close-trip-modal-title" className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Close the trip and settle up?
          </h2>
          <p className="text-[15px] text-[#6E5A4C] leading-[1.55]">
            New expenses and edits will be locked. Everyone in the trip will see the final analytics and suggested transfers.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#F3EADF] rounded-[16px] p-4">
              <span className="text-[12px] text-[#6E5A4C] block">Trip total</span>
              <span className="text-[22px] font-medium text-[#231510]">
                {formatMinor(liveTotalMinor, currency)}
              </span>
            </div>
            <div className="bg-[#F3EADF] rounded-[16px] p-4">
              <span className="text-[12px] text-[#6E5A4C] block">Suggested transfers</span>
              <span className="text-[22px] font-medium text-[#231510]">
                {data.transfersPreview.length}
              </span>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <SecondaryPill type="button" onClick={() => setCloseOpen(false)}>
              Not yet
            </SecondaryPill>
            <PrimaryPill type="button" busy={closing} onClick={handleCloseTrip}>
              Close &amp; settle
            </PrimaryPill>
          </div>
        </div>
      </Modal>

      <Toast message={toast} />
    </div>
  );
}
