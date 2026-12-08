'use client';

import { useState } from 'react';
import {
  CompareTransportDrawer,
  InsertStopModal,
  PlacesDrawer,
  type InsertStopState,
} from './ItineraryDialogs';
import { type CurrencyCode } from '@/lib/domain';
import {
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
  const [insertState, setInsertState] = useState<InsertStopState | null>(null);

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

      <CompareTransportDrawer
        open={Boolean(compareLegId)}
        onClose={() => setCompareLegId(null)}
        currency={currency}
        sortBy={sortBy}
        simulateDown={simulateDown}
        compareData={compareData}
        activeCompareLeg={activeCompareLeg}
        onChangeSort={(nextSort) => {
          setSortBy(nextSort);
          if (compareLegId) openCompare(compareLegId, nextSort, simulateDown);
        }}
        onToggleDown={() => {
          const nextDown = !simulateDown;
          setSimulateDown(nextDown);
          if (compareLegId) openCompare(compareLegId, sortBy, nextDown);
        }}
        onPickMode={pickLegMode}
      />

      <PlacesDrawer
        open={Boolean(placesStopId)}
        onClose={() => setPlacesStopId(null)}
        placesData={placesData}
        activePlacesStop={activePlacesStop}
        onAddActivity={addActivityToStop}
      />

      <InsertStopModal
        insertState={insertState}
        setInsertState={setInsertState}
        busy={busy}
        onConfirm={confirmInsertStop}
      />
    </div>
  );
}
