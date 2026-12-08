'use client';

import { useState } from 'react';
import { CloseIconButton, Drawer, Modal } from '@/components/ui/Dialog';
import { PrimaryPill, SecondaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { formatMinor, type CurrencyCode } from '@/lib/domain';
import {
  formatDuration,
  TRAVEL_MODE_KEYS,
  TRAVEL_MODES,
  type TravelMode,
} from '@/lib/domain/itinerary';
import type { PlaceSuggestion } from '@/lib/adapters/places';
import type { TransportOption, TransportSortBy } from '@/lib/adapters/transport';
import type { WorkspacePayload } from '@/lib/trips';

interface ItineraryTabProps {
  data: WorkspacePayload;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ItineraryTab({ data, onRefresh, onToast }: ItineraryTabProps) {
  const isClosed = data.trip.status === 'closed';
  const currency = data.trip.currency as CurrencyCode;
  const legByFrom = new Map(data.legs.map((l) => [l.fromStopId, l]));

  const [openPickerLegId, setOpenPickerLegId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Compare transport drawer state
  const [compareLegId, setCompareLegId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<TransportSortBy>('Balanced');
  const [simulateDown, setSimulateDown] = useState(false);
  const [compareData, setCompareData] = useState<{
    fromName: string;
    toName: string;
    distanceKm: number;
    currentMode: string | null;
    unavailable: boolean;
    options: TransportOption[];
  } | null>(null);

  // Places drawer state
  const [placesStopId, setPlacesStopId] = useState<string | null>(null);
  const [placesData, setPlacesData] = useState<{
    stopName: string;
    suggestions: PlaceSuggestion[];
  } | null>(null);

  // Insert stop modal state
  const [insertState, setInsertState] = useState<{
    afterPosition: number;
    stopAName: string;
    stopBName: string;
    oldModeLabel: string;
    step: 1 | 2;
    name: string;
    arriveAt: string;
    departAt: string;
    notes: string;
    modeBefore: TravelMode | null;
    modeAfter: TravelMode | null;
  } | null>(null);

  async function pickLegMode(legId: string, mode: TravelMode, fromName: string, toName: string, version: number) {
    if (isClosed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/legs/${legId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, version }),
      });
      if (!res.ok) {
        const d = await res.json();
        onToast(d.error || 'Could not update leg mode.');
        return;
      }
      setOpenPickerLegId(null);
      setCompareLegId(null);
      await onRefresh();
      onToast(`${fromName} → ${toName} set to ${TRAVEL_MODES[mode].label}`);
    } finally {
      setBusy(false);
    }
  }

  async function moveStop(stopId: string, action: 'move_up' | 'move_down') {
    if (isClosed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/stops/${stopId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const d = await res.json();
        onToast(d.error || 'Could not reorder stop.');
        return;
      }
      await onRefresh();
      onToast('Stops moved. Pick modes for the legs that changed');
    } finally {
      setBusy(false);
    }
  }

  async function removeStop(stopId: string, name: string) {
    if (isClosed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/stops/${stopId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const d = await res.json();
        onToast(d.error || 'Could not remove stop.');
        return;
      }
      await onRefresh();
      onToast(`${name} removed. Pick a mode for the new leg`);
    } finally {
      setBusy(false);
    }
  }

  async function openCompare(legId: string, nextSort = sortBy, down = simulateDown) {
    setCompareLegId(legId);
    const res = await fetch(
      `/api/trips/${data.trip.id}/legs/${legId}/options?sort=${nextSort}${down ? '&simulateDown=1' : ''}`
    );
    if (res.ok) {
      const json = await res.json();
      setCompareData(json);
    }
  }

  async function openPlaces(stopId: string) {
    setPlacesStopId(stopId);
    const res = await fetch(`/api/stops/${stopId}/places`);
    if (res.ok) {
      const json = await res.json();
      setPlacesData(json);
    }
  }

  async function addActivityToStop(stopId: string, stopName: string, label: string) {
    if (isClosed) return;
    const res = await fetch(`/api/trips/${data.trip.id}/stops/${stopId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_activity', activityLabel: label }),
    });
    if (res.ok) {
      await onRefresh();
      onToast(`${label} added to ${stopName}`);
    }
  }

  async function confirmInsertStop() {
    if (!insertState || isClosed) return;
    const stopName = insertState.name.trim() || 'New stop';
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/stops`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          afterPosition: insertState.afterPosition,
          name: stopName,
          arriveAt: insertState.arriveAt,
          departAt: insertState.departAt,
          notes: insertState.notes,
          modeBefore: insertState.modeBefore,
          modeAfter: insertState.modeAfter,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        onToast(d.error || 'Could not insert stop.');
        return;
      }
      const { stopAName, stopBName } = insertState;
      setInsertState(null);
      await onRefresh();
      onToast(`${stopName} inserted · ${stopAName} → ${stopName} → ${stopBName}`);
    } finally {
      setBusy(false);
    }
  }

  const activePlacesStop = placesStopId
    ? data.stops.find((s) => s.id === placesStopId) ?? null
    : null;
  const activeCompareLeg = compareLegId
    ? data.legs.find((l) => l.id === compareLegId) ?? null
    : null;

  return (
    <div className="ts-panel-swap grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-6 items-start">
      {/* Main stop & leg timeline */}
      <div className="flex flex-col">
        <div className="flex flex-wrap justify-between items-end gap-3 mb-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="m-0 text-[30px] tracking-[-0.04em] font-medium">Itinerary</h2>
            <span className="text-[15px] text-[#6E5A4C]">
              Stops hold times and plans. Each leg has its own travel mode.
            </span>
          </div>
        </div>

        {data.stops.map((st, idx) => {
          const hasLeg = idx < data.stops.length - 1;
          const nextStop = hasLeg ? data.stops[idx + 1] : null;
          const leg = hasLeg ? legByFrom.get(st.id) : null;
          const modeInfo = leg?.mode ? TRAVEL_MODES[leg.mode as TravelMode] : null;
          const needMode = Boolean(leg && !leg.mode);
          const showPicker = Boolean(leg && (needMode || openPickerLegId === leg.id));

          const canUp = !isClosed && idx > 1 && idx < data.stops.length - 1;
          const canDown = !isClosed && idx > 0 && idx < data.stops.length - 2;
          const canRemove =
            !isClosed && idx > 0 && idx < data.stops.length - 1 && data.stops.length > 2;

          return (
            <div key={st.id}>
              <div className="ts-arch-card bg-[#FFFBF4] rounded-[26px] p-3 grid grid-cols-[88px_minmax(0,1fr)] sm:grid-cols-[96px_minmax(0,1fr)] gap-4.5">
                <div className="ts-arch-wrap-sm w-[88px] sm:w-[96px] h-[112px] sm:h-[118px] bg-[#D9C2A5]">
                  <img
                    src={st.imageUrl}
                    alt={st.name}
                    className="ts-zoom-img w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-col gap-2 py-1.5 pr-1.5 min-w-0">
                  <div className="flex flex-wrap justify-between items-start gap-2.5">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] tracking-[0.18em] uppercase text-[#7B3A1D]">
                        Stop {idx + 1} · {st.stayLabel}
                      </span>
                      <span className="text-[24px] tracking-[-0.03em] font-medium">{st.name}</span>
                    </div>

                    <div className="flex gap-1.5">
                      {canUp && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => moveStop(st.id, 'move_up')}
                          aria-label={`Move ${st.name} earlier`}
                          title="Move earlier"
                          className="w-[36px] h-[36px] rounded-full border border-[#E6D9C8] grid place-items-center text-[#3B1A12] cursor-pointer hover:bg-[#F3EADF]"
                        >
                          ↑
                        </button>
                      )}
                      {canDown && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => moveStop(st.id, 'move_down')}
                          aria-label={`Move ${st.name} later`}
                          title="Move later"
                          className="w-[36px] h-[36px] rounded-full border border-[#E6D9C8] grid place-items-center text-[#3B1A12] cursor-pointer hover:bg-[#F3EADF]"
                        >
                          ↓
                        </button>
                      )}
                      {canRemove && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removeStop(st.id, st.name)}
                          aria-label={`Remove ${st.name}`}
                          title="Remove stop"
                          className="w-[36px] h-[36px] rounded-full border border-[#E6D9C8] grid place-items-center text-[#7B3A1D] cursor-pointer hover:bg-[#F2DCCB]"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {(st.arriveAt || st.departAt) && (
                    <span className="text-[14px] text-[#6E5A4C]">
                      {[st.arriveAt, st.departAt].filter(Boolean).join(' → ')}
                    </span>
                  )}

                  {st.notes && (
                    <span className="text-[14px] text-[#231510] leading-[1.5]">{st.notes}</span>
                  )}

                  <div className="flex flex-wrap gap-1.5 items-center mt-0.5">
                    {st.activities.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EADF] text-[13px]"
                      >
                        <span aria-hidden="true" className="w-[5px] h-[5px] rounded-full bg-[#C28A5C]" />
                        <span>{a.label}</span>
                      </span>
                    ))}
                    {!isClosed && (
                      <button
                        type="button"
                        onClick={() => openPlaces(st.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-[#C9B49C] text-[13px] text-[#7B3A1D] cursor-pointer hover:bg-[#F3EADF] min-h-[36px]"
                      >
                        + Places to visit
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {hasLeg && leg && nextStop && (
                <div className="grid grid-cols-[48px_minmax(0,1fr)] sm:grid-cols-[60px_minmax(0,1fr)] gap-1.5 py-1.5">
                  <div className="flex justify-center">
                    <span
                      className="w-px h-full min-h-[72px]"
                      style={{
                        backgroundImage: 'linear-gradient(#C9B49C 50%, transparent 0)',
                        backgroundSize: '1px 8px',
                      }}
                    />
                  </div>
                  <div className="flex flex-col gap-2.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-2 h-[38px] px-3.5 rounded-full text-[14px] font-medium"
                        style={{
                          backgroundColor: needMode ? '#F2DCCB' : '#EFE5D8',
                          color: needMode ? '#5A2410' : '#231510',
                        }}
                      >
                        <svg
                          width="17"
                          height="17"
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
                        <span>{modeInfo ? modeInfo.label : 'Choose a travel mode'}</span>
                      </span>

                      <span className="text-[13px] text-[#6E5A4C]">
                        {st.name} → {nextStop.name} · ~{leg.distanceKm} km
                      </span>

                      <span className="flex-1" />

                      {!isClosed && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenPickerLegId(openPickerLegId === leg.id ? null : leg.id)
                            }
                            className="h-[36px] px-3 rounded-full border border-[#E0D2C0] text-[13px] text-[#231510] cursor-pointer hover:bg-[#EFE5D8]"
                          >
                            Change mode
                          </button>
                          <button
                            type="button"
                            onClick={() => openCompare(leg.id)}
                            className="h-[36px] px-3 rounded-full border border-[#E0D2C0] text-[13px] text-[#231510] cursor-pointer hover:bg-[#EFE5D8]"
                          >
                            Compare
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setInsertState({
                                afterPosition: idx,
                                stopAName: st.name,
                                stopBName: nextStop.name,
                                oldModeLabel: modeInfo ? modeInfo.label : 'no mode',
                                step: 1,
                                name: idx === 1 ? 'Ajmer' : '',
                                arriveAt: 'Tue 16 Feb · 10:30',
                                departAt: 'Tue 16 Feb · 12:00',
                                notes: '',
                                modeBefore: (leg.mode as TravelMode) ?? null,
                                modeAfter: (leg.mode as TravelMode) ?? null,
                              })
                            }
                            className="h-[36px] px-3.5 rounded-full bg-[#3B1A12] text-[13px] text-[#FFF8EE] cursor-pointer hover:bg-[#6B2F17]"
                          >
                            + Insert stop
                          </button>
                        </>
                      )}
                    </div>

                    {showPicker && !isClosed && (
                      <div className="flex flex-wrap gap-1.5">
                        {TRAVEL_MODE_KEYS.map((mk) => {
                          const selected = leg.mode === mk;
                          return (
                            <button
                              key={mk}
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                pickLegMode(leg.id, mk, st.name, nextStop.name, leg.version)
                              }
                              className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-[12px] border text-[13px] cursor-pointer"
                              style={{
                                borderColor: selected ? '#3B1A12' : '#E0D2C0',
                                backgroundColor: selected ? '#3B1A12' : 'transparent',
                                color: selected ? '#FFF8EE' : '#231510',
                              }}
                            >
                              <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d={TRAVEL_MODES[mk].iconPath} />
                              </svg>
                              <span>{TRAVEL_MODES[mk].label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Sticky aside */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
        <div className="rounded-[26px] p-6 border border-[#E6D9C8] flex flex-col gap-3.5">
          <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
            How legs work
          </span>
          <p className="m-0 text-[15px] leading-[1.6] text-[#4A372C]">
            A <strong className="font-medium">stop</strong> is a place. A{' '}
            <strong className="font-medium">leg</strong> is the journey between two stops. If you
            insert, remove or move a stop, you&apos;ll pick modes again for the legs that changed.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {TRAVEL_MODE_KEYS.map((mk) => (
              <span
                key={mk}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#EFE5D8] text-[12px] text-[#4A372C]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={TRAVEL_MODES[mk].iconPath} />
                </svg>
                <span>{TRAVEL_MODES[mk].label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[26px] p-6 bg-[#FFFBF4] flex flex-col gap-1.5">
          <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium mb-2">
            Change history
          </span>
          {data.auditLogs.slice(0, 4).map((l) => (
            <div key={l.id} className="flex flex-col gap-0.5 py-2.5 border-t border-[#EEE3D5]">
              <span className="text-[14px] leading-[1.45]">{l.summary}</span>
              <span className="text-[12px] text-[#6E5A4C]">
                {new Date(l.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'UTC',
                })}
              </span>
            </div>
          ))}
        </div>
      </aside>

      {/* Compare Transport Drawer */}
      <Drawer
        open={Boolean(compareLegId)}
        onClose={() => setCompareLegId(null)}
        titleId="compare-drawer-title"
        maxWidthClass="max-w-[520px]"
      >
        <div className="flex justify-between items-start gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5 text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C]">
              <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
              <span>Compare transport · ~{compareData?.distanceKm ?? 0} km</span>
            </div>
            <h2
              id="compare-drawer-title"
              className="m-0 text-[32px] leading-[1.05] tracking-[-0.045em] font-medium"
            >
              {compareData ? `${compareData.fromName} → ${compareData.toName}` : 'Loading…'}
            </h2>
          </div>
          <CloseIconButton onClick={() => setCompareLegId(null)} label="Close compare drawer" />
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <SegmentedControl
            ariaLabel="Sort transport options"
            size="sm"
            trackClassName="bg-[#EFE5D8]"
            value={sortBy}
            onChange={(nextSort) => {
              setSortBy(nextSort);
              if (compareLegId) openCompare(compareLegId, nextSort, simulateDown);
            }}
            options={[
              { value: 'Cheapest', label: 'Cheapest' },
              { value: 'Fastest', label: 'Fastest' },
              { value: 'Balanced', label: 'Balanced' },
            ]}
          />
          <button
            type="button"
            onClick={() => {
              const nextDown = !simulateDown;
              setSimulateDown(nextDown);
              if (compareLegId) openCompare(compareLegId, sortBy, nextDown);
            }}
            className="text-[12px] text-[#6E5A4C] underline underline-offset-2 cursor-pointer min-h-[36px]"
          >
            {simulateDown ? 'Restore mock provider' : 'Simulate provider down'}
          </button>
        </div>

        {compareData && !compareData.unavailable ? (
          <div className="flex flex-col gap-3">
            {compareData.options.map((o, idx) => {
              const isCur = activeCompareLeg?.mode === o.mode;
              const info = TRAVEL_MODES[o.mode];
              return (
                <div
                  key={o.mode}
                  className="grid grid-cols-[46px_minmax(0,1fr)_auto] gap-3.5 items-center p-4 rounded-[20px] border"
                  style={{
                    borderColor: isCur ? '#3B1A12' : '#EADFD1',
                    backgroundColor: isCur ? '#F3EADF' : '#FFFBF4',
                  }}
                >
                  <span className="w-[46px] h-[46px] rounded-[14px] bg-[#EFE5D8] grid place-items-center text-[#3B1A12]">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={info.iconPath} />
                    </svg>
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[17px] font-medium">{info.label}</span>
                      {idx === 0 && (
                        <span className="text-[11px] tracking-[0.1em] uppercase px-2 py-0.5 rounded-full bg-[#3B1A12] text-[#FFF8EE]">
                          {sortBy}
                        </span>
                      )}
                    </div>
                    <span className="text-[13px] text-[#6E5A4C]">
                      {formatDuration(o.minutes)} ·{' '}
                      {o.priceMinor > 0 ? formatMinor(o.priceMinor, currency) : 'Free'} per person ·
                      estimate
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isCur || !activeCompareLeg}
                    onClick={() =>
                      activeCompareLeg &&
                      pickLegMode(
                        activeCompareLeg.id,
                        o.mode,
                        compareData.fromName,
                        compareData.toName,
                        activeCompareLeg.version
                      )
                    }
                    className="h-[38px] px-4 rounded-full text-[13px] font-medium cursor-pointer disabled:cursor-default whitespace-nowrap"
                    style={{
                      backgroundColor: isCur ? 'transparent' : '#3B1A12',
                      color: isCur ? '#6E5A4C' : '#FFF8EE',
                      border: isCur ? '1px solid #D6C6B3' : '0',
                    }}
                  >
                    {isCur ? 'Current' : 'Use'}
                  </button>
                </div>
              );
            })}
            <span className="text-[13px] text-[#6E5A4C] leading-[1.5]">
              Times and prices are sample estimates, not live fares. Book outside TripSplit and log
              the cost as an expense.
            </span>
          </div>
        ) : compareData?.unavailable ? (
          <div className="flex flex-col gap-3.5">
            <div className="p-4.5 rounded-[18px] bg-[#EFE5D8] flex flex-col gap-1.5">
              <span className="text-[15px] font-medium">
                Live transport data is unavailable right now.
              </span>
              <span className="text-[14px] text-[#6E5A4C] leading-[1.5]">
                You can still pick a mode for this leg yourself and add times in the stop details.
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {TRAVEL_MODE_KEYS.map((mk) => {
                const isCur = activeCompareLeg?.mode === mk;
                const info = TRAVEL_MODES[mk];
                return (
                  <button
                    key={mk}
                    type="button"
                    onClick={() =>
                      activeCompareLeg &&
                      compareData &&
                      pickLegMode(
                        activeCompareLeg.id,
                        mk,
                        compareData.fromName,
                        compareData.toName,
                        activeCompareLeg.version
                      )
                    }
                    className="flex flex-col items-center gap-2 py-4 px-2 rounded-[16px] border text-[14px] cursor-pointer"
                    style={{
                      borderColor: isCur ? '#3B1A12' : '#E0D2C0',
                      backgroundColor: isCur ? '#3B1A12' : 'transparent',
                      color: isCur ? '#FFF8EE' : '#231510',
                    }}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={info.iconPath} />
                    </svg>
                    <span>{info.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </Drawer>

      {/* Places Drawer */}
      <Drawer
        open={Boolean(placesStopId)}
        onClose={() => setPlacesStopId(null)}
        titleId="places-drawer-title"
        maxWidthClass="max-w-[480px]"
      >
        <div className="flex justify-between items-start gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5 text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C]">
              <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
              <span>Place suggestions</span>
            </div>
            <h2
              id="places-drawer-title"
              className="m-0 text-[32px] leading-[1.05] tracking-[-0.045em] font-medium"
            >
              Around {placesData?.stopName ?? activePlacesStop?.name ?? ''}
            </h2>
          </div>
          <CloseIconButton onClick={() => setPlacesStopId(null)} label="Close places drawer" />
        </div>

        <div className="flex flex-col">
          {(placesData?.suggestions ?? []).map((p) => {
            const added = Boolean(
              activePlacesStop?.activities.some((a) => a.label === p.name)
            );
            return (
              <div
                key={p.name}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-3.5 items-center py-4 border-t border-[#EEE3D5]"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] tracking-[0.18em] uppercase text-[#7B3A1D]">
                    {p.kind} · {p.duration}
                  </span>
                  <span className="text-[18px] font-medium tracking-[-0.02em]">{p.name}</span>
                  <span className="text-[13px] text-[#6E5A4C] leading-[1.45]">{p.note}</span>
                </div>
                <button
                  type="button"
                  disabled={added || !activePlacesStop}
                  onClick={() =>
                    activePlacesStop &&
                    addActivityToStop(activePlacesStop.id, activePlacesStop.name, p.name)
                  }
                  className="h-[38px] px-4 rounded-full text-[13px] font-medium cursor-pointer disabled:cursor-default whitespace-nowrap"
                  style={{
                    backgroundColor: added ? 'transparent' : '#3B1A12',
                    color: added ? '#6E5A4C' : '#FFF8EE',
                    border: added ? '1px solid #D6C6B3' : '0',
                  }}
                >
                  {added ? 'Added' : 'Add to stop'}
                </button>
              </div>
            );
          })}
        </div>

        <span className="text-[13px] text-[#6E5A4C] leading-[1.5]">
          Suggestions are curated samples, not live listings. Opening hours may differ.
        </span>
      </Drawer>

      {/* Insert Stop 2-step Modal */}
      <Modal
        open={Boolean(insertState)}
        onClose={() => setInsertState(null)}
        titleId="insert-stop-title"
      >
        {insertState && (
          <>
            <div className="flex justify-between items-start gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5 text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C]">
                  <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
                  <span>
                    Step {insertState.step} of 2 · between {insertState.stopAName} and{' '}
                    {insertState.stopBName}
                  </span>
                </div>
                <h2
                  id="insert-stop-title"
                  className="m-0 text-[32px] leading-[1] tracking-[-0.045em] font-medium"
                >
                  {insertState.step === 1 ? 'Insert a stop' : 'Confirm the new legs'}
                </h2>
              </div>
              <CloseIconButton onClick={() => setInsertState(null)} label="Close insert modal" />
            </div>

            {insertState.step === 1 ? (
              <div className="flex flex-col gap-3.5">
                <label htmlFor="ins-place" className="flex flex-col gap-2 text-[14px] font-medium">
                  <span>Place</span>
                  <input
                    id="ins-place"
                    value={insertState.name}
                    onChange={(e) =>
                      setInsertState({ ...insertState, name: e.target.value })
                    }
                    placeholder="City or town"
                    className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[16px] font-normal text-[#231510]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label htmlFor="ins-arr" className="flex flex-col gap-2 text-[14px] font-medium">
                    <span>Arrive</span>
                    <input
                      id="ins-arr"
                      value={insertState.arriveAt}
                      onChange={(e) =>
                        setInsertState({ ...insertState, arriveAt: e.target.value })
                      }
                      className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[15px] font-normal text-[#231510] min-w-0"
                    />
                  </label>
                  <label htmlFor="ins-dep" className="flex flex-col gap-2 text-[14px] font-medium">
                    <span>Depart</span>
                    <input
                      id="ins-dep"
                      value={insertState.departAt}
                      onChange={(e) =>
                        setInsertState({ ...insertState, departAt: e.target.value })
                      }
                      className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[15px] font-normal text-[#231510] min-w-0"
                    />
                  </label>
                </div>

                <label htmlFor="ins-notes" className="flex flex-col gap-2 text-[14px] font-medium">
                  <span>Notes</span>
                  <input
                    id="ins-notes"
                    value={insertState.notes}
                    onChange={(e) =>
                      setInsertState({ ...insertState, notes: e.target.value })
                    }
                    placeholder="Optional"
                    className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[15px] font-normal text-[#231510]"
                  />
                </label>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-2.5 px-4 py-3.5 rounded-[16px] bg-[#EFE5D8] text-[14px] text-[#6E5A4C]">
                  <span className="line-through">
                    {insertState.stopAName} → {insertState.stopBName} · {insertState.oldModeLabel}
                  </span>
                  <span>is replaced by two legs</span>
                </div>

                {[
                  {
                    route: `${insertState.stopAName} → ${insertState.name.trim() || 'New stop'}`,
                    current: insertState.modeBefore,
                    onPick: (m: TravelMode) =>
                      setInsertState({ ...insertState, modeBefore: m }),
                  },
                  {
                    route: `${insertState.name.trim() || 'New stop'} → ${insertState.stopBName}`,
                    current: insertState.modeAfter,
                    onPick: (m: TravelMode) =>
                      setInsertState({ ...insertState, modeAfter: m }),
                  },
                ].map((legCfg) => (
                  <div
                    key={legCfg.route}
                    className="flex flex-col gap-2.5 p-4 rounded-[18px] border border-[#E6D9C8]"
                  >
                    <span className="text-[17px] font-medium">{legCfg.route}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {TRAVEL_MODE_KEYS.map((mk) => {
                        const on = legCfg.current === mk;
                        return (
                          <button
                            key={mk}
                            type="button"
                            onClick={() => legCfg.onPick(mk)}
                            className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-[12px] border text-[13px] cursor-pointer"
                            style={{
                              borderColor: on ? '#3B1A12' : '#E0D2C0',
                              backgroundColor: on ? '#3B1A12' : 'transparent',
                              color: on ? '#FFF8EE' : '#231510',
                            }}
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d={TRAVEL_MODES[mk].iconPath} />
                            </svg>
                            <span>{TRAVEL_MODES[mk].label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between items-center gap-3 flex-wrap">
              <SecondaryPill
                onClick={() =>
                  insertState.step === 2
                    ? setInsertState({ ...insertState, step: 1 })
                    : setInsertState(null)
                }
              >
                {insertState.step === 1 ? 'Cancel' : 'Back'}
              </SecondaryPill>

              <PrimaryPill
                busy={busy}
                disabled={insertState.step === 1 && !insertState.name.trim()}
                onClick={() =>
                  insertState.step === 1
                    ? setInsertState({ ...insertState, step: 2 })
                    : confirmInsertStop()
                }
              >
                {insertState.step === 1 ? 'Next: legs' : 'Insert & confirm'}
              </PrimaryPill>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
