'use client';

import { Avatar } from '@/components/ui/Avatar';
import { RouteMap } from './RouteMap';
import { formatMinor, formatNetMinor, type CurrencyCode } from '@/lib/domain';
import { formatDuration, TRAVEL_MODES, type TravelMode } from '@/lib/domain/itinerary';
import type { WorkspacePayload } from '@/lib/trips';

interface OverviewTabProps {
  data: WorkspacePayload;
  onGoTab: (tab: 'Itinerary' | 'Expenses' | 'Members') => void;
}

export function OverviewTab({ data, onGoTab }: OverviewTabProps) {
  const currency = data.trip.currency as CurrencyCode;
  const me = data.currentUser.id;
  const isAdmin = data.currentUser.role === 'admin';

  const liveExpenses = data.expenses.filter((e) => e.deletedAt === null);
  const totalMinor = liveExpenses.reduce((s, e) => s + e.amountMinor, 0);
  const myBal = data.balances.find((b) => b.userId === me) ?? {
    paidMinor: 0,
    consumedMinor: 0,
    netMinor: 0,
  };

  const legByFrom = new Map(data.legs.map((l) => [l.fromStopId, l]));
  const needModeCount = data.stops.slice(0, -1).filter((st) => {
    const leg = legByFrom.get(st.id);
    return !leg || !leg.mode;
  }).length;

  const attention: Array<{ text: string; cta: string; tab: 'Itinerary' | 'Members' }> = [];
  if (needModeCount > 0) {
    attention.push({
      text: `${needModeCount} leg${needModeCount > 1 ? 's need' : ' needs'} a travel mode`,
      cta: 'Itinerary',
      tab: 'Itinerary',
    });
  }
  if (isAdmin && data.joinRequests.length > 0) {
    attention.push({
      text: `${data.joinRequests[0].name} asked to join`,
      cta: 'Review',
      tab: 'Members',
    });
  }

  const memberById = new Map(data.members.map((m) => [m.userId, m]));

  const stats = [
    {
      label: 'Trip total',
      value: formatMinor(totalMinor, currency),
      sub: `${liveExpenses.length} expense${liveExpenses.length === 1 ? '' : 's'}`,
      color: '#231510',
    },
    {
      label: 'You paid',
      value: formatMinor(myBal.paidMinor, currency),
      sub: 'Money out of your pocket',
      color: '#231510',
    },
    {
      label: 'Your share',
      value: formatMinor(myBal.consumedMinor, currency),
      sub: 'What you consumed',
      color: '#231510',
    },
    {
      label: myBal.netMinor >= 0 ? "You're owed" : 'You owe',
      value: formatMinor(Math.abs(myBal.netMinor), currency),
      sub: 'Running balance',
      color: myBal.netMinor >= 0 ? '#2F5E44' : '#7B3A1D',
    },
  ];

  return (
    <div className="ts-panel-swap flex flex-col gap-5">
      {/* 4 stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-[#FFFBF4] rounded-[22px] p-5 flex flex-col gap-2.5"
          >
            <span className="text-[13px] text-[#6E5A4C]">{s.label}</span>
            <span
              className="text-[clamp(24px,2.5vw,30px)] tracking-[-0.04em] font-medium"
              style={{ color: s.color }}
            >
              {s.value}
            </span>
            <span className="text-[13px] text-[#6E5A4C]">{s.sub}</span>
          </div>
        ))}
      </div>

      {/* Route + Attention + Balances */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="bg-[#FFFBF4] rounded-[28px] p-6.5 flex flex-col gap-4.5">
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-2.5 text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
              <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
              <span>Route</span>
            </div>
            <button
              type="button"
              onClick={() => onGoTab('Itinerary')}
              className="text-[14px] text-[#6E5A4C] hover:text-[#231510] cursor-pointer min-h-[44px]"
            >
              Open itinerary →
            </button>
          </div>

          <div className="flex flex-col">
            {data.stops.map((st, idx) => {
              const hasLeg = idx < data.stops.length - 1;
              const leg = hasLeg ? legByFrom.get(st.id) : null;
              const modeInfo = leg?.mode ? TRAVEL_MODES[leg.mode as TravelMode] : null;
              const estMin =
                leg?.mode === 'train'
                  ? Math.round((leg.distanceKm / 62) * 60 + 30)
                  : leg?.mode === 'bus'
                  ? Math.round((leg.distanceKm / 45) * 60 + 20)
                  : leg?.mode === 'cab'
                  ? Math.round((leg.distanceKm / 55) * 60)
                  : leg?.mode === 'flight'
                  ? 250
                  : null;

              return (
                <div key={st.id}>
                  <div className="grid grid-cols-[28px_minmax(0,1fr)_auto] gap-3.5 items-center">
                    <span className="w-[28px] h-[28px] rounded-full bg-[#3B1A12] text-[#FFF8EE] grid place-items-center text-[12px]">
                      {idx + 1}
                    </span>
                    <span className="text-[19px] tracking-[-0.02em] font-medium truncate">
                      {st.name}
                    </span>
                    <span className="text-[13px] text-[#6E5A4C] text-right">{st.stayLabel}</span>
                  </div>

                  {hasLeg && (
                    <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-3.5">
                      <span className="justify-self-center w-px h-[38px] bg-[#D6C6B3]" />
                      <span
                        className="self-center inline-flex items-center gap-2 text-[13px]"
                        style={{ color: modeInfo ? '#6E5A4C' : '#7B3A1D' }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path
                            d={
                              modeInfo
                                ? modeInfo.iconPath
                                : 'M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z'
                            }
                          />
                        </svg>
                        <span>
                          {modeInfo
                            ? `${modeInfo.label}${estMin ? ` · est. ${formatDuration(estMin)}` : ''}`
                            : 'Choose a travel mode'}
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {attention.length > 0 && (
            <div className="rounded-[24px] p-5.5 bg-[#EBDDCA] flex flex-col gap-3">
              <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
                Needs attention
              </span>
              {attention.map((a) => (
                <button
                  key={a.text}
                  type="button"
                  onClick={() => onGoTab(a.tab)}
                  className="flex justify-between items-center gap-3 px-3.5 py-3 rounded-[14px] bg-[#FFFBF4] text-[15px] text-[#231510] text-left cursor-pointer hover:bg-[#FFF8EE] min-h-[44px]"
                >
                  <span>{a.text}</span>
                  <span className="text-[#7B3A1D] whitespace-nowrap font-medium">{a.cta} →</span>
                </button>
              ))}
            </div>
          )}

          <div className="bg-[#FFFBF4] rounded-[28px] p-6.5 flex flex-col gap-1.5">
            <div className="flex justify-between items-center gap-3 mb-2">
              <h2 className="m-0 text-[22px] tracking-[-0.03em] font-medium">Balances</h2>
              <button
                type="button"
                onClick={() => onGoTab('Expenses')}
                className="text-[14px] text-[#6E5A4C] hover:text-[#231510] cursor-pointer min-h-[44px]"
              >
                Expenses →
              </button>
            </div>

            {data.balances.map((b) => {
              const m = memberById.get(b.userId);
              if (!m) return null;
              const netColor =
                b.netMinor > 0 ? '#2F5E44' : b.netMinor < 0 ? '#7B3A1D' : '#6E5A4C';
              return (
                <div
                  key={b.userId}
                  className="grid grid-cols-[34px_minmax(0,1fr)_auto] gap-3 items-center py-2.5 border-t border-[#EEE3D5]"
                >
                  <Avatar initials={m.initials} color={m.avatarColor} size="sm" />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[15px] font-medium truncate">
                      {m.userId === me ? `${m.firstName} (you)` : m.firstName}
                    </span>
                    <span className="text-[13px] text-[#6E5A4C]">
                      Paid {formatMinor(b.paidMinor, currency)} · Share{' '}
                      {formatMinor(b.consumedMinor, currency)}
                    </span>
                  </div>
                  <span className="text-[17px] font-medium" style={{ color: netColor }}>
                    {formatNetMinor(b.netMinor, currency)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive route map */}
      <RouteMap stops={data.stops} legs={data.legs} />
    </div>
  );
}
