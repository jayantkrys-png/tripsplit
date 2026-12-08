'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { PrimaryPill, PrimaryPillLink } from '@/components/ui/PillButton';
import { Toast } from '@/components/ui/Toast';
import { getCorridorStopSuggestions } from '@/lib/adapters/ai';
import { getCuratedDestinationPhoto } from '@/lib/adapters/images';
import { CURRENCY_META, formatDateRange, type CurrencyCode } from '@/lib/domain';

interface CreateTripWizardProps {
  userInitials: string;
  userColor: string;
  defaultCurrency: CurrencyCode;
  defaultPref: 'Cheapest' | 'Fastest' | 'Balanced';
}

const STEP_COPY: Record<number, [string, string, string]> = {
  1: ['Step 1 · Basics', 'Start with the basics.', 'The basics everyone will see. You can change all of this later.'],
  2: ['Step 2 · Route', 'Where do you stop along the way?', 'Add the places between your start and end. Use the arrows to change the order.'],
  3: ['Step 3 · Review', 'Check the details.', "Check the details, then create it. You'll be the admin."],
  4: ['Trip created', 'Invite your group.', 'Share the link or the six-letter code. Anyone who joins sees the same plan.'],
};

export function CreateTripWizard({
  userInitials,
  userColor,
  defaultCurrency,
  defaultPref,
}: CreateTripWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');
  const [dest, setDest] = useState('');
  const [startDate, setStartDate] = useState('2027-02-14');
  const [endDate, setEndDate] = useState('2027-02-19');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [stops, setStops] = useState<string[]>([]);
  const [stopDraft, setStopDraft] = useState('');
  const [travelPref, setTravelPref] = useState<'Cheapest' | 'Fastest' | 'Balanced'>(defaultPref);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [livePhoto, setLivePhoto] = useState<string | null>(null);

  const [createdTrip, setCreatedTrip] = useState<{
    id: string;
    joinCode: string;
    inviteSlug: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  useEffect(() => {
    const o = origin.trim();
    const d = dest.trim();
    if (!o || !d) {
      setSuggestions([]);
      setLivePhoto(null);
      return;
    }

    setSuggestions(getCorridorStopSuggestions(o, d));
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/ai/suggest-stops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ origin: o, destination: d }),
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { stops?: string[]; photoUrl?: string };
        if (!cancelled) {
          if (Array.isArray(json.stops) && json.stops.length > 0) {
            setSuggestions(json.stops);
          }
          if (json.photoUrl) {
            setLivePhoto(json.photoUrl);
          }
        }
      } catch {
        // Keep local corridor suggestions
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [origin, dest]);

  const dateError = Boolean(startDate && endDate && endDate < startDate);
  const step1Blocked =
    !name.trim() || !origin.trim() || !dest.trim() || !startDate || !endDate || dateError;

  const dayCount =
    startDate && endDate && !dateError
      ? Math.max(
          1,
          Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1
        )
      : 0;

  const allRouteStops = [origin.trim() || 'Start', ...stops, dest.trim() || 'End'];

  function addStop(custom?: string) {
    const val = (custom ?? stopDraft).trim();
    if (!val) return;
    setStops((prev) => [...prev, val]);
    if (!custom) setStopDraft('');
  }

  function moveStop(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= stops.length) return;
    setStops((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  async function saveDraftAndExit() {
    if (!name.trim() && !origin.trim() && !dest.trim()) {
      router.push('/trips');
      return;
    }
    setBusy(true);
    try {
      await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || 'Untitled trip',
          originName: origin.trim() || 'Origin',
          destinationName: dest.trim() || 'Destination',
          startDate: startDate || null,
          endDate: endDate || null,
          currency,
          stops,
          travelPref,
          status: 'draft',
        }),
      });
      router.push('/trips');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleNext() {
    setError('');
    if (step === 1) {
      if (step1Blocked) return;
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    if (step === 3) {
      setBusy(true);
      try {
        const res = await fetch('/api/trips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            originName: origin.trim(),
            destinationName: dest.trim(),
            startDate,
            endDate,
            currency,
            stops,
            travelPref,
            status: 'upcoming',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not create trip.');
          return;
        }
        setCreatedTrip(data.trip);
        setStep(4);
      } catch {
        setError('Could not create trip. Try again.');
      } finally {
        setBusy(false);
      }
    }
  }

  function copyText(value: string, label: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopied(true);
    showToast(label);
    setTimeout(() => setCopied(false), 2400);
  }

  const [eyebrow, title, lede] = STEP_COPY[step];
  const inviteLink = createdTrip
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/auth?mode=join&code=${createdTrip.joinCode}`
    : '';

  return (
    <div className="min-h-screen bg-[#F5EEE4] text-[#231510] flex flex-col">
      <header className="min-h-[76px] py-3 px-4 sm:px-12 flex flex-wrap items-center justify-between gap-4 border-b border-[#E6D9C8]">
        <Link href="/dashboard" className="text-[19px] tracking-[0.3em] font-medium text-[#7B3A1D]">
          TRIPSPLIT
        </Link>

        <div className="flex items-center gap-1.5" aria-label="Trip creation progress">
          {(['Basics', 'Route', 'Review', 'Invite'] as const).map((label, idx) => {
            const n = idx + 1;
            const on = n === step;
            const done = n < step;
            return (
              <span
                key={label}
                className="flex items-center gap-2 h-[34px] rounded-full text-[13px] font-medium"
                style={{
                  padding: on ? '0 12px 0 4px' : '0 4px',
                  backgroundColor: on ? '#EBDDCA' : 'transparent',
                }}
              >
                <span
                  className="w-[26px] h-[26px] rounded-full grid place-items-center text-[12px]"
                  style={{
                    backgroundColor: on || done ? '#3B1A12' : '#EBDDCA',
                    color: on || done ? '#FFF8EE' : '#6E5A4C',
                  }}
                >
                  {done ? '✓' : n}
                </span>
                {on && <span>{label}</span>}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={saveDraftAndExit}
          disabled={busy}
          className="text-[15px] text-[#6E5A4C] hover:text-[#231510] cursor-pointer min-h-[44px]"
        >
          Save draft &amp; exit
        </button>
      </header>

      <main id="main-content" className="flex-1 py-8 sm:py-14 px-4 sm:px-12">
        <div className="max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">
          {/* Left column: current step */}
          <section key={step} className="ts-step-in flex flex-col gap-7">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
                <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
                <span>{eyebrow}</span>
              </div>
              <h1
                className="m-0 text-[clamp(38px,4.6vw,60px)] leading-[0.98] tracking-[-0.05em] font-medium text-balance"
                style={{ fontStretch: '90%' }}
              >
                {title}
              </h1>
              <p className="m-0 text-[17px] leading-[1.6] text-[#6E5A4C] max-w-[520px]">{lede}</p>
            </div>

            {step === 1 && (
              <div className="flex flex-col gap-4">
                <label htmlFor="trip-name" className="flex flex-col gap-2 text-[15px] font-medium">
                  <span>Trip name</span>
                  <input
                    id="trip-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rajasthan, Slowly"
                    className="h-[56px] px-4.5 rounded-[16px] border border-[#EADFD1] bg-[#FFFBF4] text-[17px] font-normal text-[#231510]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label htmlFor="trip-origin" className="flex flex-col gap-2 text-[15px] font-medium">
                    <span>Starting from</span>
                    <input
                      id="trip-origin"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      placeholder="Delhi"
                      className="h-[56px] px-4.5 rounded-[16px] border border-[#EADFD1] bg-[#FFFBF4] text-[17px] font-normal text-[#231510] min-w-0"
                    />
                  </label>
                  <label htmlFor="trip-dest" className="flex flex-col gap-2 text-[15px] font-medium">
                    <span>Final destination</span>
                    <input
                      id="trip-dest"
                      value={dest}
                      onChange={(e) => setDest(e.target.value)}
                      placeholder="Udaipur"
                      className="h-[56px] px-4.5 rounded-[16px] border border-[#EADFD1] bg-[#FFFBF4] text-[17px] font-normal text-[#231510] min-w-0"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label htmlFor="trip-start" className="flex flex-col gap-2 text-[15px] font-medium">
                    <span>Start date</span>
                    <input
                      id="trip-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-[56px] px-4.5 rounded-[16px] border border-[#EADFD1] bg-[#FFFBF4] text-[16px] font-normal text-[#231510] min-w-0"
                    />
                  </label>
                  <label htmlFor="trip-end" className="flex flex-col gap-2 text-[15px] font-medium">
                    <span>End date</span>
                    <input
                      id="trip-end"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      aria-invalid={dateError}
                      className="h-[56px] px-4.5 rounded-[16px] border bg-[#FFFBF4] text-[16px] font-normal text-[#231510] min-w-0"
                      style={{ borderColor: dateError ? '#B4552D' : '#EADFD1' }}
                    />
                  </label>
                </div>

                {dateError && (
                  <span role="alert" className="text-[14px] text-[#7B3A1D]">
                    End date must be on or after the start date.
                  </span>
                )}

                <div className="flex flex-col gap-2">
                  <span className="text-[15px] font-medium">Base currency</span>
                  <div className="flex flex-wrap gap-2">
                    {(['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((c) => (
                      <Chip key={c} selected={currency === c} onClick={() => setCurrency(c)}>
                        {CURRENCY_META[c].label}
                      </Chip>
                    ))}
                  </div>
                  <span className="text-[13px] text-[#6E5A4C]">
                    All expenses on this trip use one currency.
                  </span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col">
                {allRouteStops.map((stopName, i) => {
                  const isEnd = i === 0 || i === allRouteStops.length - 1;
                  const midIdx = i - 1;
                  return (
                    <div key={`${stopName}-${i}`}>
                      <div
                        className="grid grid-cols-[36px_minmax(0,1fr)_auto] gap-3.5 items-center p-3.5 rounded-[18px] border"
                        style={{
                          backgroundColor: isEnd ? '#EFE5D8' : '#FFFBF4',
                          borderColor: isEnd ? 'transparent' : '#EADFD1',
                        }}
                      >
                        <span
                          className="w-[36px] h-[36px] rounded-full grid place-items-center text-[13px] font-medium"
                          style={{
                            backgroundColor: isEnd ? '#3B1A12' : '#EBDDCA',
                            color: isEnd ? '#FFF8EE' : '#3B1A12',
                          }}
                        >
                          {i + 1}
                        </span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-[11px] tracking-[0.16em] uppercase text-[#7B3A1D]">
                            {i === 0 ? 'Start' : i === allRouteStops.length - 1 ? 'Destination' : 'Stop'}
                          </span>
                          <span className="text-[18px] font-medium tracking-[-0.02em] truncate">
                            {stopName}
                          </span>
                        </div>
                        {!isEnd && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              aria-label={`Move ${stopName} earlier`}
                              disabled={midIdx === 0}
                              onClick={() => moveStop(midIdx, -1)}
                              className="w-[36px] h-[36px] rounded-full border border-[#E6D9C8] grid place-items-center text-[#3B1A12] disabled:opacity-35 cursor-pointer"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${stopName} later`}
                              disabled={midIdx === stops.length - 1}
                              onClick={() => moveStop(midIdx, 1)}
                              className="w-[36px] h-[36px] rounded-full border border-[#E6D9C8] grid place-items-center text-[#3B1A12] disabled:opacity-35 cursor-pointer"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${stopName}`}
                              onClick={() =>
                                setStops((prev) => prev.filter((_, idx) => idx !== midIdx))
                              }
                              className="w-[36px] h-[36px] rounded-full border border-[#E6D9C8] grid place-items-center text-[#7B3A1D] cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>
                      {i < allRouteStops.length - 1 && (
                        <div className="h-5 ml-8 border-l border-dashed border-[#C9B49C]" />
                      )}
                    </div>
                  );
                })}

                <div className="flex gap-2.5 mt-4.5">
                  <input
                    aria-label="Add intermediate stop"
                    value={stopDraft}
                    onChange={(e) => setStopDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addStop();
                      }
                    }}
                    placeholder="Add a stop, e.g. Jaipur"
                    className="flex-1 min-w-0 h-[54px] px-4.5 rounded-full border border-[#EADFD1] bg-[#FFFBF4] text-[16px] text-[#231510]"
                  />
                  <button
                    type="button"
                    onClick={() => addStop()}
                    className="h-[54px] px-5.5 rounded-full bg-[#3B1A12] text-[#FFF8EE] text-[15px] font-medium cursor-pointer hover:bg-[#6B2F17]"
                  >
                    Add stop
                  </button>
                </div>

                {suggestions.filter((s) => !stops.includes(s)).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3 items-center">
                    <span className="text-[13px] text-[#6E5A4C] mr-1">
                      Suggested for {origin.trim()} → {dest.trim()}:
                    </span>
                    {suggestions
                      .filter((s) => !stops.includes(s))
                      .map((label) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => addStop(label)}
                          className="h-[34px] px-3 rounded-full border border-dashed border-[#C9B49C] text-[13px] text-[#7B3A1D] cursor-pointer hover:bg-[#F3EADF]"
                        >
                          + {label}
                        </button>
                      ))}
                  </div>
                )}

                <span className="text-[13px] text-[#6E5A4C] mt-3.5">
                  You&apos;ll choose a travel mode for each leg inside the trip. Stops stay editable
                  after creation.
                </span>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-3.5">
                <div className="bg-[#FFFBF4] rounded-[24px] px-5.5 py-1.5 flex flex-col">
                  {[
                    { label: 'Trip name', value: name, editStep: 1 as const },
                    { label: 'Route', value: allRouteStops.join(' → '), editStep: 2 as const },
                    {
                      label: 'Dates',
                      value: `${formatDateRange(`${startDate}T00:00:00Z`, `${endDate}T00:00:00Z`)} · ${dayCount} days`,
                      editStep: 1 as const,
                    },
                    { label: 'Currency', value: CURRENCY_META[currency].label, editStep: 1 as const },
                    { label: 'Members', value: 'Just you, for now', editStep: null },
                  ].map((r, idx) => (
                    <div
                      key={r.label}
                      className={`grid grid-cols-[120px_minmax(0,1fr)_auto] gap-3.5 items-center py-4 ${
                        idx > 0 ? 'border-t border-[#EEE3D5]' : ''
                      }`}
                    >
                      <span className="text-[14px] text-[#6E5A4C]">{r.label}</span>
                      <span className="text-[16px] font-medium truncate">{r.value}</span>
                      {r.editStep && (
                        <button
                          type="button"
                          onClick={() => setStep(r.editStep)}
                          className="text-[14px] text-[#7B3A1D] cursor-pointer hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[15px] font-medium">
                    Travel preference <span className="font-normal text-[#6E5A4C]">· optional</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(['Cheapest', 'Fastest', 'Balanced'] as const).map((p) => (
                      <Chip
                        key={p}
                        selected={travelPref === p}
                        onClick={() => setTravelPref(p)}
                      >
                        {p}
                      </Chip>
                    ))}
                  </div>
                  <span className="text-[13px] text-[#6E5A4C]">
                    Used to sort transport comparisons later. You become the trip admin.
                  </span>
                </div>
              </div>
            )}

            {step === 4 && createdTrip && (
              <div className="flex flex-col gap-4">
                <div className="bg-[#3B1A12] text-[#FFF8EE] rounded-[28px] p-6.5 flex flex-col gap-4">
                  <span className="text-[12px] tracking-[0.22em] uppercase text-[#E0B48A]">
                    Invite link
                  </span>
                  <div className="flex items-center gap-2.5 h-[56px] pl-5 pr-1.5 rounded-full bg-[#FFF8EE]/10 border border-[#FFF8EE]/20">
                    <span className="flex-1 text-[15px] truncate">{inviteLink}</span>
                    <button
                      type="button"
                      onClick={() => copyText(inviteLink, 'Invite link copied')}
                      className="h-[44px] px-5 rounded-full bg-[#FFF8EE] text-[#3B1A12] text-[15px] font-medium cursor-pointer"
                    >
                      {copied ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-[15px] text-[#FFF8EE]/75">Join code</span>
                    <span className="text-[32px] tracking-[0.24em] font-medium">
                      {createdTrip.joinCode}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['WhatsApp', `Join ${name} on TripSplit: ${inviteLink} (code ${createdTrip.joinCode})`],
                    ['Email', inviteLink],
                    ['Copy code', createdTrip.joinCode],
                  ].map(([label, val]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => copyText(val, `${label} copied`)}
                      className="h-[50px] rounded-[16px] border border-[#E6D9C8] bg-[#FFFBF4] text-[15px] text-[#231510] cursor-pointer hover:bg-[#F3EADF]"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <span className="text-[14px] text-[#6E5A4C] leading-[1.55]">
                  Invitees sign in, then join. Each person&apos;s join time is recorded, so nobody is
                  charged for costs from before they joined unless you include them.
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-[14px] bg-[#F2DCCB] border border-[#E2BFA4] text-[#5A2410] text-[14px]"
              >
                {error}
              </div>
            )}

            <div className="flex justify-between items-center gap-3 flex-wrap pt-2">
              {step > 1 && step < 4 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 1 | 2)}
                  className="h-[52px] px-5.5 rounded-full border border-[#D6C6B3] text-[16px] text-[#231510] cursor-pointer hover:bg-[#F3EADF]"
                >
                  Back
                </button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <PrimaryPill
                  size="lg"
                  busy={busy}
                  disabled={step === 1 && step1Blocked}
                  onClick={handleNext}
                >
                  {step === 3 ? 'Create trip' : 'Continue'}
                </PrimaryPill>
              ) : createdTrip ? (
                <PrimaryPillLink href={`/trips/${createdTrip.id}?tab=Itinerary`} size="lg">
                  Open trip workspace
                </PrimaryPillLink>
              ) : null}
            </div>
          </section>

          {/* Right sticky preview */}
          <aside className="lg:sticky lg:top-7 bg-[#FFFBF4] rounded-[32px] p-3 flex flex-col">
            <div className="relative h-[clamp(240px,26vw,340px)] rounded-[24px] overflow-hidden bg-[#C9A988]">
              <img
                src={livePhoto ?? getCuratedDestinationPhoto(dest || origin || name || 'roadtrip')}
                alt={dest.trim() || origin.trim() || 'Destination preview'}
                className="ts-kenburns absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#FFFBF4]/94 text-[11px] tracking-[0.18em] uppercase font-medium">
                <span
                  aria-hidden="true"
                  className="w-[6px] h-[6px] rounded-full"
                  style={{ backgroundColor: step === 4 ? '#C28A5C' : '#9A8B7E' }}
                />
                <span>{step === 4 ? 'Created · Upcoming' : 'Draft'}</span>
              </div>
              <div className="absolute left-4 right-4 bottom-4 px-4.5 py-3.5 rounded-[18px] bg-[#3A1A12]/55 backdrop-blur-[14px] border border-[#FFF0DE]/20 text-[#FFF8EE] flex flex-wrap items-center gap-2.5 text-[15px]">
                {allRouteStops.map((r, i) => (
                  <span key={`${r}-${i}`} className="flex items-center gap-2.5">
                    {i > 0 && <span aria-hidden="true" className="w-4 h-px bg-[#FFF8EE]/60" />}
                    <span>{r}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="px-3.5 pt-5 pb-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5 text-[14px] text-[#6E5A4C]">
                <span>
                  {dayCount > 0
                    ? `${formatDateRange(`${startDate}T00:00:00Z`, `${endDate}T00:00:00Z`)} · ${dayCount} days`
                    : 'Dates to decide'}
                </span>
                <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#C28A5C]" />
                <span>{CURRENCY_META[currency].label}</span>
              </div>
              <span className="text-[clamp(28px,3vw,38px)] leading-[1.02] tracking-[-0.045em] font-medium">
                {name.trim() || 'Untitled trip'}
              </span>
              <div className="flex items-center gap-2.5 mt-1.5">
                <Avatar initials={userInitials} color={userColor} size="sm" />
                <span className="text-[14px] text-[#6E5A4C]">You · admin</span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Toast message={toast} />
    </div>
  );
}
