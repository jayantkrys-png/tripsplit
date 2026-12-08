'use client';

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

export interface InsertStopState {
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
}

interface CompareTransportDrawerProps {
  open: boolean;
  onClose: () => void;
  currency: CurrencyCode;
  sortBy: TransportSortBy;
  simulateDown: boolean;
  compareData: {
    fromName: string;
    toName: string;
    distanceKm: number;
    currentMode: string | null;
    unavailable: boolean;
    options: TransportOption[];
  } | null;
  activeCompareLeg: WorkspacePayload['legs'][number] | null;
  onChangeSort: (nextSort: TransportSortBy) => void;
  onToggleDown: () => void;
  onPickMode: (
    legId: string,
    mode: TravelMode,
    fromName: string,
    toName: string,
    version: number
  ) => void;
}

export function CompareTransportDrawer({
  open,
  onClose,
  currency,
  sortBy,
  simulateDown,
  compareData,
  activeCompareLeg,
  onChangeSort,
  onToggleDown,
  onPickMode,
}: CompareTransportDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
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
        <CloseIconButton onClick={onClose} label="Close compare drawer" />
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <SegmentedControl
          ariaLabel="Sort transport options"
          size="sm"
          trackClassName="bg-[#EFE5D8]"
          value={sortBy}
          onChange={onChangeSort}
          options={[
            { value: 'Cheapest', label: 'Cheapest' },
            { value: 'Fastest', label: 'Fastest' },
            { value: 'Balanced', label: 'Balanced' },
          ]}
        />
        <button
          type="button"
          onClick={onToggleDown}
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
                    onPickMode(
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
            Times and prices are sample estimates, not live fares. Book outside TripSplit and log the
            cost as an expense.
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
                    onPickMode(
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
  );
}

interface PlacesDrawerProps {
  open: boolean;
  onClose: () => void;
  placesData: { stopName: string; suggestions: PlaceSuggestion[] } | null;
  activePlacesStop: WorkspacePayload['stops'][number] | null;
  onAddActivity: (stopId: string, stopName: string, label: string) => void;
}

export function PlacesDrawer({
  open,
  onClose,
  placesData,
  activePlacesStop,
  onAddActivity,
}: PlacesDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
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
        <CloseIconButton onClick={onClose} label="Close places drawer" />
      </div>

      <div className="flex flex-col">
        {(placesData?.suggestions ?? []).map((p) => {
          const added = Boolean(activePlacesStop?.activities.some((a) => a.label === p.name));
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
                  onAddActivity(activePlacesStop.id, activePlacesStop.name, p.name)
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
  );
}

interface InsertStopModalProps {
  insertState: InsertStopState | null;
  setInsertState: (next: InsertStopState | null) => void;
  busy: boolean;
  onConfirm: () => void;
}

export function InsertStopModal({
  insertState,
  setInsertState,
  busy,
  onConfirm,
}: InsertStopModalProps) {
  return (
    <Modal open={Boolean(insertState)} onClose={() => setInsertState(null)} titleId="insert-stop-title">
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
                  onChange={(e) => setInsertState({ ...insertState, name: e.target.value })}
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
                    onChange={(e) => setInsertState({ ...insertState, arriveAt: e.target.value })}
                    className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[15px] font-normal text-[#231510] min-w-0"
                  />
                </label>
                <label htmlFor="ins-dep" className="flex flex-col gap-2 text-[14px] font-medium">
                  <span>Depart</span>
                  <input
                    id="ins-dep"
                    value={insertState.departAt}
                    onChange={(e) => setInsertState({ ...insertState, departAt: e.target.value })}
                    className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[15px] font-normal text-[#231510] min-w-0"
                  />
                </label>
              </div>

              <label htmlFor="ins-notes" className="flex flex-col gap-2 text-[14px] font-medium">
                <span>Notes</span>
                <input
                  id="ins-notes"
                  value={insertState.notes}
                  onChange={(e) => setInsertState({ ...insertState, notes: e.target.value })}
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
                  onPick: (m: TravelMode) => setInsertState({ ...insertState, modeBefore: m }),
                },
                {
                  route: `${insertState.name.trim() || 'New stop'} → ${insertState.stopBName}`,
                  current: insertState.modeAfter,
                  onPick: (m: TravelMode) => setInsertState({ ...insertState, modeAfter: m }),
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
                  : onConfirm()
              }
            >
              {insertState.step === 1 ? 'Next: legs' : 'Insert & confirm'}
            </PrimaryPill>
          </div>
        </>
      )}
    </Modal>
  );
}
