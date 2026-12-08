'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';
import { SecondaryPill } from '@/components/ui/PillButton';
import { Toast } from '@/components/ui/Toast';
import { formatMinor, formatNetMinor, type CurrencyCode } from '@/lib/domain';

const CAT_COLORS: Record<string, string> = {
  Stay: '#7B3A1D',
  Food: '#C28A5C',
  Transport: '#8E9A78',
  Activities: '#A0714D',
  Shopping: '#6F7F5E',
  Other: '#9A8B7E',
};

export interface SettlementPayload {
  trip: {
    id: string;
    name: string;
    currency: string;
    status: string;
    closedAt: string | null;
    creatorFirstName: string;
    stopCount: number;
    memberCount: number;
    coverImage: string;
  };
  currentUser: {
    id: string;
    role: string;
  };
  members: Array<{
    userId: string;
    name: string;
    firstName: string;
    initials: string;
    avatarColor: string;
    upiId: string | null;
  }>;
  balances: Array<{
    userId: string;
    paidMinor: number;
    consumedMinor: number;
    netMinor: number;
  }>;
  transfers: Array<{
    id: string;
    fromUserId: string;
    toUserId: string;
    amountMinor: number;
    paidAt: string | null;
  }>;
  analytics: {
    totalMinor: number;
    categories: Array<{
      category: string;
      amountMinor: number;
      percent: number;
    }>;
    days: Array<{
      dateIso: string;
      label: string;
      amountMinor: number;
    }>;
  };
}

function csvCell(val: string | number): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function SettlementClient({ initialData }: { initialData: SettlementPayload }) {
  const [data, setData] = useState<SettlementPayload>(initialData);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToastState] = useState<string | null>(null);
  function setToast(msg: string | null) {
    setToastState(msg);
    if (msg) setTimeout(() => setToastState((cur) => (cur === msg ? null : cur)), 3200);
  }

  const currency = data.trip.currency as CurrencyCode;
  const isClosed = data.trip.status === 'closed';
  const memberById = new Map(data.members.map((m) => [m.userId, m]));

  const paidCount = data.transfers.filter((t) => t.paidAt !== null).length;

  async function togglePaid(transferId: string, currentPaidAt: string | null) {
    if (!isClosed || transferId.startsWith('preview_')) {
      setToast('Close the trip first to track payment notes.');
      return;
    }
    setBusyId(transferId);
    try {
      const res = await fetch(`/api/transfers/${transferId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paid: currentPaidAt === null }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setToast(err.error ?? 'Could not update payment note.');
        return;
      }
      const updated = (await res.json()) as { id: string; paidAt: string | null };
      setData((prev) => ({
        ...prev,
        transfers: prev.transfers.map((t) =>
          t.id === updated.id ? { ...t, paidAt: updated.paidAt } : t
        ),
      }));
      setToast(updated.paidAt ? 'Marked as paid.' : 'Payment note cleared.');
    } finally {
      setBusyId(null);
    }
  }

  function handleDownloadCsv() {
    const lines: string[] = [];
    lines.push(['Trip', data.trip.name].map(csvCell).join(','));
    lines.push(['Total', formatMinor(data.analytics.totalMinor, currency)].map(csvCell).join(','));
    lines.push('');
    lines.push(['Member', 'Paid', 'Consumed', 'Net'].map(csvCell).join(','));
    for (const b of data.balances) {
      const m = memberById.get(b.userId);
      lines.push(
        [
          m?.name ?? b.userId,
          formatMinor(b.paidMinor, currency),
          formatMinor(b.consumedMinor, currency),
          formatNetMinor(b.netMinor, currency),
        ]
          .map(csvCell)
          .join(',')
      );
    }
    lines.push('');
    lines.push(['From', 'To', 'Amount', 'Status'].map(csvCell).join(','));
    for (const t of data.transfers) {
      const from = memberById.get(t.fromUserId)?.name ?? t.fromUserId;
      const to = memberById.get(t.toUserId)?.name ?? t.toUserId;
      lines.push(
        [
          from,
          to,
          formatMinor(t.amountMinor, currency),
          t.paidAt ? 'Paid' : 'Pending',
        ]
          .map(csvCell)
          .join(',')
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-settlement.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Summary CSV downloaded.');
  }

  const maxPaidOrConsumed = Math.max(
    1,
    ...data.balances.flatMap((b) => [b.paidMinor, b.consumedMinor])
  );
  const maxDayMinor = Math.max(1, ...data.analytics.days.map((d) => d.amountMinor));

  // Build conic gradient stops for category donut
  let runningPct = 0;
  const gradientStops = data.analytics.categories
    .map((c) => {
      const start = runningPct;
      runningPct += c.percent;
      const color = CAT_COLORS[c.category] ?? '#9A8B7E';
      return `${color} ${start}% ${runningPct}%`;
    })
    .join(', ');

  const closedLabel = data.trip.closedAt
    ? `Trip closed · ${new Date(data.trip.closedAt).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })}`
    : 'Settlement preview · Trip still open';

  return (
    <div className="max-w-[1200px] mx-auto px-[clamp(16px,4vw,44px)] pt-7 pb-16 flex flex-col gap-6 ts-reveal">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] text-[#6E5A4C]">
        <Link href="/trips" className="hover:text-[#7B3A1D]">
          My Trips
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/trips/${data.trip.id}`} className="hover:text-[#7B3A1D] truncate">
          {data.trip.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#231510] font-medium">Settlement</span>
      </nav>

      {/* Hero */}
      <section className="bg-[#FFFBF4] rounded-[30px] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] gap-6 items-center">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.2em] font-medium text-[#6E5A4C]">
            <span className="w-2 h-2 rounded-full bg-[#3F7A5A]" />
            <span>{closedLabel}</span>
          </div>
          <h1 className="text-[clamp(34px,4vw,52px)] leading-[1] tracking-[-0.045em] font-medium text-[#231510]">
            Time to <em className="not-italic text-[#7B3A1D]">settle up.</em>
          </h1>
          <p className="text-[16px] text-[#6E5A4C] leading-[1.6] max-w-[540px]">
            TripSplit calculated simplified transfers from saved expense shares. Pay each other directly outside the app, then mark transfers as paid to keep a record.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <SecondaryPill type="button" onClick={handleDownloadCsv}>
              Download summary
            </SecondaryPill>
            <Link
              href={`/trips/${data.trip.id}?tab=Expenses`}
              className="inline-flex items-center h-[42px] px-5 rounded-full border border-[#D6C6B3] text-[14px] font-medium text-[#231510] hover:bg-[#F3EADF] transition-colors"
            >
              {isClosed ? 'Review locked expenses' : 'Back to expenses'}
            </Link>
          </div>
        </div>

        <div className="relative min-h-[220px] rounded-[24px] overflow-hidden ts-arch-wrap ts-arch-self">
          <img
            src={data.trip.coverImage}
            alt={data.trip.name}
            className="w-full h-full object-cover min-h-[220px]"
          />
          <div
            className="absolute bottom-3.5 left-3.5 right-3.5 p-4 rounded-[16px] text-[#FFF8EE]"
            style={{
              backgroundColor: 'rgba(58,26,18,0.52)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255,240,222,0.2)',
            }}
          >
            <span className="text-[12px] uppercase tracking-[0.16em] text-[#E0B48A] block">
              Total trip cost
            </span>
            <span className="text-[clamp(26px,3vw,34px)] font-medium tracking-[-0.03em] block mt-0.5">
              {formatMinor(data.analytics.totalMinor, currency)}
            </span>
            <span className="text-[13px] text-[#FFF8EE]/85">
              {data.trip.memberCount} people · {data.trip.stopCount} stops
            </span>
          </div>
        </div>
      </section>

      {/* Suggested transfers dark panel */}
      <section className="bg-[#3B1A12] text-[#FFF8EE] rounded-[30px] p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[12px] uppercase tracking-[0.2em] text-[#E0B48A] block mb-1.5">
              Suggested transfers
            </span>
            <h2 className="text-[clamp(24px,3vw,32px)] font-medium tracking-[-0.035em] leading-[1.1]">
              {data.transfers.length === 0
                ? 'Everyone is already even.'
                : `${data.transfers.length} ${data.transfers.length === 1 ? 'payment' : 'payments'} and everyone is even.`}
            </h2>
          </div>
          {data.transfers.length > 0 && (
            <span className="text-[14px] text-[#E0B48A]">
              {paidCount} of {data.transfers.length} marked paid
            </span>
          )}
        </div>

        {data.transfers.length === 0 ? (
          <p className="text-[15px] text-[#FFF8EE]/80">
            No transfers needed for this trip.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {data.transfers.map((t) => {
              const from = memberById.get(t.fromUserId);
              const to = memberById.get(t.toUserId);
              const isPaid = t.paidAt !== null;
              const canMark =
                isClosed &&
                (data.currentUser.role === 'admin' ||
                  data.currentUser.id === t.fromUserId ||
                  data.currentUser.id === t.toUserId);

              return (
                <div
                  key={t.id}
                  className={`rounded-[20px] px-4 py-3.5 bg-[#4D2419] border border-[#653224] flex flex-wrap items-center justify-between gap-4 transition-opacity ${
                    isPaid ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        initials={from?.initials ?? '?'}
                        color={from?.avatarColor ?? '#C28A5C'}
                        size="md"
                      />
                      <span className="font-medium text-[15px]">
                        {from?.firstName ?? 'Member'}
                      </span>
                    </div>
                    <span className="text-[14px] text-[#E0B48A]">
                      pays {formatMinor(t.amountMinor, currency)} to
                    </span>
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        initials={to?.initials ?? '?'}
                        color={to?.avatarColor ?? '#7B3A1D'}
                        size="md"
                      />
                      <div>
                        <span className="font-medium text-[15px] block">
                          {to?.firstName ?? 'Member'}
                        </span>
                        {to?.upiId && (
                          <span className="text-[12px] text-[#E0B48A]">
                            UPI: {to.upiId}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {canMark ? (
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => togglePaid(t.id, t.paidAt)}
                      className={`min-h-[44px] px-4 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                        isPaid
                          ? 'bg-[#3F7A5A] text-[#FFF8EE]'
                          : 'bg-[#FFF8EE] text-[#3B1A12] hover:bg-[#EBDDCA]'
                      }`}
                    >
                      {isPaid ? 'Paid ✓' : 'Mark as paid'}
                    </button>
                  ) : (
                    <span className="text-[13px] text-[#E0B48A]">
                      {isPaid ? 'Paid ✓' : isClosed ? 'Pending' : 'Preview'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <p className="text-[13px] text-[#FFF8EE]/70">
          Marking a transfer as paid is a shared note for the group. TripSplit does not move money.
        </p>
      </section>

      {/* Per-person cards */}
      <section aria-label="Per-person breakdown" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {data.balances.map((b) => {
          const m = memberById.get(b.userId);
          const isMe = b.userId === data.currentUser.id;
          return (
            <div
              key={b.userId}
              className={`bg-[#FFFBF4] rounded-[24px] p-5 flex flex-col gap-3 ${
                isMe ? 'ring-2 ring-[#7B3A1D]' : ''
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Avatar
                  initials={m?.initials ?? '?'}
                  color={m?.avatarColor ?? '#C28A5C'}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-[15px] font-medium text-[#231510] truncate">
                    {m?.name ?? 'Member'}
                  </div>
                  {isMe && <span className="text-[12px] text-[#7B3A1D]">You</span>}
                </div>
              </div>
              <div>
                <span className="text-[12px] text-[#6E5A4C] block">Consumed</span>
                <span className="text-[24px] font-medium tracking-[-0.03em] text-[#231510]">
                  {formatMinor(b.consumedMinor, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[13px] pt-2 border-t border-[#EEE3D5]">
                <span className="text-[#6E5A4C]">
                  Paid {formatMinor(b.paidMinor, currency)}
                </span>
                <span
                  className="font-medium"
                  style={{ color: b.netMinor >= 0 ? '#2F5E44' : '#7B3A1D' }}
                >
                  {b.netMinor >= 0
                    ? `Owed ${formatMinor(b.netMinor, currency)}`
                    : `Owes ${formatMinor(Math.abs(b.netMinor), currency)}`}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Analytics: Paid vs consumed + Category donut + Day-wise spending */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Paid vs consumed */}
        <section className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Paid vs consumed
          </h2>
          <div className="flex flex-col gap-4">
            {data.balances.map((b) => {
              const m = memberById.get(b.userId);
              const paidPct = Math.round((b.paidMinor / maxPaidOrConsumed) * 100);
              const consPct = Math.round((b.consumedMinor / maxPaidOrConsumed) * 100);
              return (
                <div key={b.userId} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[#231510]">{m?.firstName ?? 'Member'}</span>
                    <span className="text-[#6E5A4C]">
                      Paid {formatMinor(b.paidMinor, currency)} · Share{' '}
                      {formatMinor(b.consumedMinor, currency)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="h-2.5 rounded-full bg-[#EFE5D8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#3B1A12]"
                        style={{ width: `${paidPct}%` }}
                      />
                    </div>
                    <div className="h-2.5 rounded-full bg-[#EFE5D8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C28A5C]"
                        style={{ width: `${consPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-[12px] text-[#6E5A4C] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3B1A12]" /> Paid
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C28A5C]" /> Consumed
            </span>
          </div>
        </section>

        {/* By category */}
        <section className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Spending by category
          </h2>
          {data.analytics.categories.length === 0 ? (
            <p className="text-[14px] text-[#6E5A4C]">No expenses recorded yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-6 items-center">
              <div
                className="w-[150px] h-[150px] rounded-full mx-auto relative grid place-items-center"
                style={{
                  background: gradientStops
                    ? `conic-gradient(${gradientStops})`
                    : '#EFE5D8',
                }}
              >
                <div className="w-[92px] h-[92px] rounded-full bg-[#FFFBF4] grid place-items-center text-center px-2">
                  <span className="text-[12px] text-[#6E5A4C] leading-tight">
                    {data.analytics.categories.length} categories
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                {data.analytics.categories.map((c) => (
                  <div
                    key={c.category}
                    className="flex items-center justify-between text-[14px]"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CAT_COLORS[c.category] ?? '#9A8B7E' }}
                      />
                      <span className="text-[#231510]">{c.category}</span>
                    </div>
                    <span className="text-[#6E5A4C]">
                      {formatMinor(c.amountMinor, currency)} ({c.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Day-wise spending */}
      <section className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
        <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
          Day-wise spending
        </h2>
        {data.analytics.days.length === 0 ? (
          <p className="text-[14px] text-[#6E5A4C]">No day-wise expenses yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 items-end pt-4">
            {data.analytics.days.map((d) => {
              const heightPct = Math.max(8, Math.round((d.amountMinor / maxDayMinor) * 100));
              return (
                <div key={d.dateIso} className="flex flex-col items-center gap-2">
                  <span className="text-[12px] font-medium text-[#231510]">
                    {formatMinor(d.amountMinor, currency)}
                  </span>
                  <div className="w-full h-[120px] rounded-[14px] bg-[#EFE5D8] flex items-end p-1.5">
                    <div
                      className="w-full rounded-[10px] bg-[#7B3A1D]"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[12px] text-[#6E5A4C]">{d.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* How this was calculated */}
      <section className="bg-[#F3EADF] rounded-[26px] p-6 flex flex-col gap-4">
        <h2 className="text-[20px] font-medium tracking-[-0.03em] text-[#231510]">
          How this was calculated
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[14px] text-[#4A372C]">
          <div>
            <span className="font-medium text-[#231510] block mb-1">1. Saved shares</span>
            Each expense stores the exact paise shares of its participants at write time.
          </div>
          <div>
            <span className="font-medium text-[#231510] block mb-1">2. Net balance</span>
            Paid minus consumed equals net balance. Positive is owed, negative owes.
          </div>
          <div>
            <span className="font-medium text-[#231510] block mb-1">3. Greedy matching</span>
            The largest debtor is matched with the largest creditor in deterministic code.
          </div>
          <div>
            <span className="font-medium text-[#231510] block mb-1">4. Zero lost paise</span>
            All math uses integer minor units, so credits and debts always balance to zero.
          </div>
        </div>
      </section>

      <Toast message={toast} />
    </div>
  );
}
