'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Avatar, AvatarStack } from '@/components/ui/Avatar';
import { PrimaryPillLink } from '@/components/ui/PillButton';
import { CURATED_PHOTOS } from '@/lib/adapters/images';
import { formatMinor, type CurrencyCode } from '@/lib/domain';

export interface DashboardTrip {
  id: string;
  name: string;
  route: string;
  originName: string;
  destinationName: string;
  dateRangeLabel: string;
  dayCount: number;
  status: string;
  currency: CurrencyCode;
  coverImage: string;
  daysUntilStart: number | null;
  members: Array<{ name: string; initials: string; avatarColor: string }>;
}

export interface DashboardOpenTrip {
  id: string;
  name: string;
  hostFirstName: string;
  dateRangeLabel: string;
  goingCount: number;
  coverImage: string;
}

export interface DashboardActivity {
  id: string;
  actorInitials: string;
  actorColor: string;
  text: string;
  when: string;
}

interface DashboardClientProps {
  firstName: string;
  userInitials: string;
  userColor: string;
  unreadCount: number;
  trips: DashboardTrip[];
  openTrips: DashboardOpenTrip[];
  activity: DashboardActivity[];
}

const STATUS_DOT: Record<string, string> = {
  upcoming: '#7B3A1D',
  planning: '#C28A5C',
  draft: '#9A8B7E',
  ongoing: '#3F7A5A',
  closed: '#6F7F5E',
};

function capStatus(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function DashboardClient({
  firstName,
  userInitials,
  userColor,
  unreadCount,
  trips,
  openTrips,
  activity,
}: DashboardClientProps) {
  const [search, setSearch] = useState('');

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const q = search.trim().toLowerCase();
  const filteredTrips = q
    ? trips.filter((t) => (t.name + t.route).toLowerCase().includes(q))
    : trips;

  // Featured nearest upcoming trip (without duplicating it in the grid below)
  const featured =
    filteredTrips.find((t) => t.status === 'upcoming') ?? null;
  const remaining = featured
    ? filteredTrips.filter((t) => t.id !== featured.id)
    : filteredTrips;

  return (
    <div className="flex flex-col gap-12">
      {/* Header */}
      <header className="flex flex-wrap justify-between items-center gap-6">
        <div className="flex flex-col gap-2">
          <h1
            className="m-0 text-[clamp(34px,3.4vw,46px)] leading-[1] tracking-[-0.045em] font-medium"
            style={{ fontStretch: '92%' }}
          >
            {greeting}, <em className="italic text-[#7B3A1D]">{firstName}.</em>
          </h1>
          <span className="text-[17px] text-[#6E5A4C]">Here&apos;s what&apos;s coming up.</span>
        </div>

        <div className="flex items-center gap-2.5 flex-1 basis-[280px] justify-end min-w-0">
          <label
            htmlFor="dash-search"
            className="flex items-center gap-2.5 h-[48px] px-4.5 rounded-full bg-[#FFFBF4] border border-[#E6D9C8] flex-1 min-w-0 max-w-[280px] text-[#6E5A4C]"
          >
            <svg
              width="18"
              height="18"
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
              id="dash-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trips, friends, places"
              className="border-0 outline-none bg-transparent text-[15px] text-[#231510] w-full"
            />
          </label>

          <Link
            href="/notifications"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
            className="relative w-[48px] h-[48px] rounded-full border border-[#E6D9C8] bg-[#FFFBF4] grid place-items-center text-[#3B1A12] hover:bg-[#F3EADF] transition-colors shrink-0"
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
              <path d="M18 9.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15.5 18 9.5ZM10.3 20a2 2 0 0 0 3.4 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-3 w-2 h-2 rounded-full bg-[#7B3A1D] border-2 border-[#FFFBF4]" />
            )}
          </Link>

          <Link href="/settings" aria-label="Profile & Settings">
            <Avatar initials={userInitials} color={userColor} size="lg" />
          </Link>
        </div>
      </header>

      {/* Your trips */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-baseline gap-4.5">
            <h2 className="m-0 text-[30px] tracking-[-0.04em] font-medium">Your trips</h2>
            {trips.length > 0 && (
              <Link
                href="/trips"
                className="text-[15px] text-[#6E5A4C] underline underline-offset-4 decoration-[#D6C6B3] hover:text-[#231510]"
              >
                View all {trips.length}
              </Link>
            )}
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
        </div>

        {trips.length === 0 ? (
          <div className="bg-[#FFFBF4] rounded-[32px] p-7 sm:p-14 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">
            <div className="ts-arch-wrap ts-arch-self aspect-[4/5] max-h-[420px] rounded-[22px] bg-[#D9C2A5]">
              <img
                src={CURATED_PHOTOS.planning}
                alt="Map, notebook and camera"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
                <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
                <span>No trips yet</span>
              </div>
              <h3 className="m-0 text-[clamp(34px,3.8vw,52px)] leading-[1] tracking-[-0.045em] font-medium text-balance">
                Your first trip <em className="italic text-[#7B3A1D]">starts here.</em>
              </h3>
              <p className="m-0 text-[18px] leading-[1.6] text-[#6E5A4C] max-w-[460px]">
                Name it, add a stop or two and invite your friends. Add the route and costs as you
                go.
              </p>
              <div className="flex flex-wrap gap-3 items-center">
                <PrimaryPillLink href="/trips/new" size="lg">
                  Create your first trip
                </PrimaryPillLink>
                <Link
                  href="/auth?mode=join&code=RJ7K2Q"
                  className="text-[16px] px-3 py-2 text-[#3B1A12] underline underline-offset-4 decoration-[#D6C6B3]"
                >
                  Join with a code
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            {featured && (
              <Link
                href={`/trips/${featured.id}`}
                className="ts-arch-card ts-reveal flex flex-col bg-[#FFFBF4] rounded-[32px] p-3 text-[#231510]"
              >
                <div className="relative h-[clamp(260px,30vw,390px)] rounded-[24px] overflow-hidden bg-[#C9A988]">
                  <img
                    src={featured.coverImage}
                    alt={featured.name}
                    className="ts-kenburns ts-zoom-img absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute top-4.5 left-4.5 flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFBF4]/94 text-[12px] tracking-[0.18em] uppercase font-medium">
                    <span
                      aria-hidden="true"
                      className="w-[7px] h-[7px] rounded-full bg-[#7B3A1D]"
                    />
                    <span>
                      Upcoming
                      {featured.daysUntilStart !== null && featured.daysUntilStart > 0
                        ? ` · in ${featured.daysUntilStart} days`
                        : ''}
                    </span>
                  </div>
                  <div className="absolute right-4.5 bottom-4.5 px-5 py-3.5 rounded-[18px] bg-[#3A1A12]/55 backdrop-blur-[14px] border border-[#FFF0DE]/20 text-[#FFF8EE] flex items-center gap-2.5 text-[15px]">
                    <span>{featured.route}</span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between items-end gap-6 px-4 sm:px-5 pt-6 pb-4">
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2.5 text-[15px] text-[#6E5A4C]">
                      <span>Next up</span>
                      <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#C28A5C]" />
                      <span>{featured.dateRangeLabel}</span>
                      <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#C28A5C]" />
                      <span>{featured.dayCount} days</span>
                    </div>
                    <span className="text-[clamp(32px,3.6vw,46px)] leading-[1] tracking-[-0.045em] font-medium">
                      {featured.name}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <div className="flex items-center gap-3">
                      <AvatarStack people={featured.members} />
                      <span className="text-[15px] text-[#6E5A4C]">
                        {featured.members.length} travellers
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-4 pl-5 pr-1.5 py-1.5 rounded-full bg-[#3B1A12] text-[#FFF8EE] text-[15px] font-medium">
                      <span>Open trip</span>
                      <span className="w-[36px] h-[36px] rounded-full bg-[#FFF8EE] grid place-items-center">
                        <span className="w-[6px] h-[6px] rounded-full bg-[#3B1A12]" />
                      </span>
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {remaining.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {remaining.map((t) => {
                  const targetHref =
                    t.status === 'closed' ? `/trips/${t.id}/settlement` : `/trips/${t.id}`;
                  return (
                    <Link
                      key={t.id}
                      href={targetHref}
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
                          <span>{capStatus(t.status)}</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 px-3 pt-4 pb-1.5">
                        <div className="flex items-center gap-2 text-[14px] text-[#6E5A4C]">
                          <span className="truncate">{t.route}</span>
                          <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#C28A5C] shrink-0" />
                          <span className="shrink-0">{t.dayCount} days</span>
                        </div>
                        <span className="text-[24px] leading-[1.1] tracking-[-0.035em] font-medium">
                          {t.name}
                        </span>
                      </div>

                      <div className="mt-auto mx-3 pt-3.5 pb-1.5 border-t border-[#EEE3D5] flex justify-between items-center gap-2.5 text-[14px]">
                        <span className="text-[#6E5A4C]">{t.dateRangeLabel}</span>
                        <span className="flex items-center gap-1.5 text-[#3B1A12]">
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <path d="M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
                          </svg>
                          {t.members.length}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {filteredTrips.length === 0 && (
              <div className="bg-[#FFFBF4] rounded-[26px] p-10 text-center text-[#6E5A4C]">
                No trips match &ldquo;{search}&rdquo;.
              </div>
            )}
          </>
        )}
      </section>

      {/* Open trips & Recent activity */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="bg-[#FFFBF4] rounded-[28px] p-7 flex flex-col gap-5">
          <div className="flex justify-between items-end gap-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2.5 text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
                <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
                <span>From friends</span>
              </div>
              <h2 className="m-0 text-[26px] tracking-[-0.04em] font-medium">
                Open trips you could join
              </h2>
            </div>
            <Link href="/community" className="text-[14px] text-[#6E5A4C] hover:text-[#231510] whitespace-nowrap">
              Community →
            </Link>
          </div>

          {openTrips.length === 0 ? (
            <p className="m-0 py-6 border-t border-[#EEE3D5] text-[15px] text-[#6E5A4C]">
              No open trips from friends right now.
            </p>
          ) : (
            openTrips.map((o) => (
              <div
                key={o.id}
                className="ts-arch-card grid grid-cols-[92px_minmax(0,1fr)_auto] gap-4.5 items-center pt-4.5 border-t border-[#EEE3D5]"
              >
                <div className="ts-arch-wrap-sm w-[92px] h-[108px] bg-[#D9C2A5]">
                  <img
                    src={o.coverImage}
                    alt={o.name}
                    className="ts-zoom-img w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] tracking-[0.18em] uppercase text-[#7B3A1D]">
                    Open · {o.goingCount} going
                  </span>
                  <span className="text-[21px] tracking-[-0.03em] font-medium truncate">
                    {o.name}
                  </span>
                  <span className="text-[14px] text-[#6E5A4C]">
                    {o.hostFirstName} · {o.dateRangeLabel}
                  </span>
                </div>
                <Link
                  href="/community"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border border-[#D6C6B3] text-[14px] font-medium text-[#231510] hover:bg-[#F3EADF] transition-colors whitespace-nowrap"
                >
                  <span aria-hidden="true" className="w-[5px] h-[5px] rounded-full bg-[#3B1A12]" />
                  <span>View trip</span>
                </Link>
              </div>
            ))
          )}
        </div>

        <div className="rounded-[28px] p-7 border border-[#E6D9C8] flex flex-col gap-1.5">
          <h2 className="m-0 mb-3 text-[20px] tracking-[-0.03em] font-medium">
            Recent activity
          </h2>
          {activity.length === 0 ? (
            <p className="m-0 py-6 border-t border-[#EEE3D5] text-[15px] text-[#6E5A4C]">
              Activity from your shared trips will appear here.
            </p>
          ) : (
            activity.map((a) => (
              <div
                key={a.id}
                className="grid grid-cols-[34px_minmax(0,1fr)] gap-3.5 py-3 border-t border-[#EEE3D5]"
              >
                <Avatar initials={a.actorInitials} color={a.actorColor} size="sm" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[15px] leading-[1.45] text-[#231510]">{a.text}</span>
                  <span className="text-[13px] text-[#6E5A4C]">{a.when}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
