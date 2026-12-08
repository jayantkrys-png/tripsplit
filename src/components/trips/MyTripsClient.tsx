'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Chip } from '@/components/ui/Chip';
import { PrimaryPillLink } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { formatMinor, type CurrencyCode } from '@/lib/domain';

export interface MyTripRow {
  id: string;
  name: string;
  route: string;
  dateRangeLabel: string;
  status: string;
  role: 'Admin' | 'Member';
  isCreator: boolean;
  currency: CurrencyCode;
  expenseCount: number;
  myNetMinor: number;
  coverImage: string;
}

const FILTERS = ['All', 'Upcoming', 'Planning', 'Draft', 'Closed', 'Created by me'] as const;
type FilterKey = (typeof FILTERS)[number];

const STATUS_DOT: Record<string, string> = {
  upcoming: '#7B3A1D',
  planning: '#C28A5C',
  draft: '#9A8B7E',
  ongoing: '#3F7A5A',
  closed: '#6F7F5E',
};

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function balanceLabel(t: MyTripRow): { text: string; color: string } {
  if (t.expenseCount === 0) return { text: 'No expenses yet', color: '#6E5A4C' };
  if (t.status === 'closed' && t.myNetMinor === 0) return { text: 'Settled', color: '#6E5A4C' };
  if (t.myNetMinor < 0) {
    return {
      text: `You owe ${formatMinor(Math.abs(t.myNetMinor), t.currency)}`,
      color: '#7B3A1D',
    };
  }
  if (t.myNetMinor > 0) {
    return {
      text: `You're owed ${formatMinor(t.myNetMinor, t.currency)}`,
      color: '#2F5E44',
    };
  }
  return { text: 'Even', color: '#6E5A4C' };
}

export function MyTripsClient({ initialTrips }: { initialTrips: MyTripRow[] }) {
  const [trips, setTrips] = useState<MyTripRow[]>(initialTrips);
  const [filter, setFilter] = useState<FilterKey>('All');
  const [q, setQ] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function refreshTrips() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/trips');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setTrips(data.trips ?? []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  const matchesFilter = (t: MyTripRow, f: FilterKey) => {
    if (f === 'All') return true;
    if (f === 'Created by me') return t.role === 'Admin' || t.isCreator;
    return cap(t.status) === f;
  };

  const query = q.trim().toLowerCase();
  const visible = trips.filter(
    (t) => matchesFilter(t, filter) && (!query || (t.name + t.route).toLowerCase().includes(query))
  );

  const upcomingCount = trips.filter((t) => t.status === 'upcoming').length;
  const subtitle =
    trips.length === 0
      ? 'Nothing here yet.'
      : `${trips.length} trip${trips.length === 1 ? '' : 's'} · ${upcomingCount} upcoming`;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap justify-between items-end gap-5">
        <div className="flex flex-col gap-2">
          <h1
            className="m-0 text-[clamp(36px,3.8vw,52px)] leading-[1] tracking-[-0.045em] font-medium"
            style={{ fontStretch: '92%' }}
          >
            My trips
          </h1>
          <span className="text-[17px] text-[#6E5A4C]">{subtitle}</span>
        </div>

        <PrimaryPillLink
          href="/trips/new"
          icon={
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          }
        >
          Create trip
        </PrimaryPillLink>
      </header>

      <div className="flex flex-wrap justify-between items-center gap-3.5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter trips">
          {FILTERS.map((f) => (
            <Chip
              key={f}
              selected={filter === f}
              onClick={() => setFilter(f)}
              count={trips.filter((t) => matchesFilter(t, f)).length}
            >
              {f}
            </Chip>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="trips-search"
            className="flex items-center gap-2.5 h-[44px] px-4 rounded-full bg-[#FFFBF4] border border-[#E6D9C8] w-[min(260px,68vw)] text-[#6E5A4C]"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4" />
            </svg>
            <input
              id="trips-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search trips or places"
              className="border-0 outline-none bg-transparent text-[15px] text-[#231510] w-full"
            />
          </label>

          <SegmentedControl
            ariaLabel="Trip view mode"
            size="sm"
            value={view}
            onChange={setView}
            options={[
              {
                value: 'grid',
                label: '',
                ariaLabel: 'Grid view',
                icon: (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
                  </svg>
                ),
              },
              {
                value: 'list',
                label: '',
                ariaLabel: 'List view',
                icon: (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                ),
              },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="bg-[#FFFBF4] rounded-[26px] p-2.5 flex flex-col gap-3.5 animate-pulse"
            >
              <div className="h-[200px] rounded-[18px] bg-[#EFE5D8]" />
              <div className="h-[14px] w-1/2 rounded-lg bg-[#EFE5D8] mx-3 mt-1" />
              <div className="h-[22px] w-3/4 rounded-lg bg-[#EFE5D8] mx-3 mb-4" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-[28px] p-7 sm:p-14 border border-[#E2BFA4] bg-[#FBEFE6] flex flex-col items-start gap-3.5"
        >
          <span className="text-[12px] tracking-[0.22em] uppercase text-[#7B3A1D] font-medium">
            Couldn&apos;t load trips
          </span>
          <h2 className="m-0 text-[32px] tracking-[-0.04em] font-medium">
            We lost the signal for a moment.
          </h2>
          <p className="m-0 text-[16px] leading-[1.6] text-[#6E5A4C] max-w-[520px]">
            Your trips are safe. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={refreshTrips}
            className="h-[46px] px-5.5 rounded-full bg-[#3B1A12] text-[#FFF8EE] text-[15px] font-medium cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-[28px] p-8 sm:p-14 bg-[#FFFBF4] flex flex-col items-center text-center gap-3.5">
          <h2 className="m-0 text-[32px] tracking-[-0.04em] font-medium">
            {trips.length === 0 ? 'No trips yet.' : 'No trips match.'}
          </h2>
          <p className="m-0 text-[16px] leading-[1.6] text-[#6E5A4C] max-w-[440px]">
            {trips.length === 0
              ? 'Create one, or ask a friend for a join code.'
              : 'Try another filter or search term.'}
          </p>
          <Link
            href="/trips/new"
            className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-full border border-[#D6C6B3] text-[15px] font-medium text-[#231510] hover:bg-[#F3EADF]"
          >
            <span aria-hidden="true" className="w-[5px] h-[5px] rounded-full bg-[#3B1A12]" />
            <span>Create a trip</span>
          </Link>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((t) => {
            const bal = balanceLabel(t);
            const href =
              t.status === 'closed'
                ? `/trips/${t.id}/settlement`
                : `/trips/${t.id}`;
            return (
              <Link
                key={t.id}
                href={href}
                className="ts-arch-card flex flex-col bg-[#FFFBF4] rounded-[26px] p-2.5 text-[#231510]"
              >
                <div className="relative h-[200px] rounded-[18px] overflow-hidden bg-[#D9C2A5]">
                  <img
                    src={t.coverImage}
                    alt={t.name}
                    className={`ts-zoom-img w-full h-full object-cover ${
                      t.status === 'closed' ? 'saturate-75' : ''
                    }`}
                  />
                  <div className="absolute top-3.5 left-3.5 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFBF4]/94 text-[11px] tracking-[0.18em] uppercase font-medium">
                    <span
                      aria-hidden="true"
                      className="w-[6px] h-[6px] rounded-full"
                      style={{ backgroundColor: STATUS_DOT[t.status] ?? '#9A8B7E' }}
                    />
                    <span>{cap(t.status)}</span>
                  </div>
                  <div className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-full bg-[#3A1A12]/60 backdrop-blur-[10px] text-[#FFF8EE] text-[12px]">
                    {t.role}
                  </div>
                </div>

                <div className="flex flex-col gap-2 px-3 pt-4 pb-1.5">
                  <span className="text-[14px] text-[#6E5A4C] truncate">{t.route}</span>
                  <span className="text-[24px] leading-[1.1] tracking-[-0.035em] font-medium">
                    {t.name}
                  </span>
                </div>

                <div className="mt-auto mx-3 pt-3.5 pb-1.5 border-t border-[#EEE3D5] flex justify-between items-center gap-2.5 text-[14px]">
                  <span className="text-[#6E5A4C]">{t.dateRangeLabel}</span>
                  <span className="font-medium" style={{ color: bal.color }}>
                    {bal.text}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#FFFBF4] rounded-[28px] px-6 py-2 flex flex-col">
          {visible.map((t, i) => {
            const bal = balanceLabel(t);
            const href = t.status === 'closed' ? `/trips/${t.id}/settlement` : `/trips/${t.id}`;
            return (
              <Link
                key={t.id}
                href={href}
                className={`ts-arch-card grid grid-cols-[64px_minmax(0,1fr)_auto] gap-4.5 items-center py-4 text-[#231510] ${
                  i > 0 ? 'border-t border-[#EEE3D5]' : ''
                }`}
              >
                <div className="ts-arch-wrap-sm w-[64px] h-[76px] bg-[#D9C2A5]">
                  <img
                    src={t.coverImage}
                    alt={t.name}
                    className={`ts-zoom-img w-full h-full object-cover ${
                      t.status === 'closed' ? 'saturate-75' : ''
                    }`}
                  />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[#6E5A4C]">
                    <span
                      aria-hidden="true"
                      className="w-[6px] h-[6px] rounded-full"
                      style={{ backgroundColor: STATUS_DOT[t.status] ?? '#9A8B7E' }}
                    />
                    <span>
                      {cap(t.status)} · {t.role}
                    </span>
                  </span>
                  <span className="text-[20px] tracking-[-0.03em] font-medium truncate">
                    {t.name}
                  </span>
                  <span className="text-[14px] text-[#6E5A4C] truncate">
                    {t.route} · {t.dateRangeLabel}
                  </span>
                </div>
                <span className="text-[15px] font-medium whitespace-nowrap" style={{ color: bal.color }}>
                  {bal.text}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
