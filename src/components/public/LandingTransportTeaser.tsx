'use client';

import { useState } from 'react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

const LEGS = [
  {
    key: 'train',
    mode: 'Train · Shatabdi Express',
    detail: 'New Delhi 06:10 → Jaipur 10:35 · direct',
    price: '₹1,080 / person',
    mins: 265,
    cost: 1080,
    duration: '4h 25m door to door',
    icon: 'M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM4 10h16M8 21l2-4M16 21l-2-4M8.5 13.5h.01M15.5 13.5h.01',
  },
  {
    key: 'plane',
    mode: 'Flight · DEL → JAI',
    detail: 'Departs 07:40 · 1h 5m in the air · direct',
    price: '₹3,400 / person',
    mins: 190,
    cost: 3400,
    duration: '3h 10m door to door',
    icon: 'M3 13l7-1 4-7h2l-2 7 5 .5 1.5-2H22l-1 4-1 4h-1.5L18 17.5l-5 .5 2 5h-2l-4-6-6-1z',
  },
  {
    key: 'car',
    mode: 'Drive · via NH48',
    detail: '281 km · 1 cab · fuel and tolls split four ways',
    price: '₹650 / person',
    mins: 310,
    cost: 650,
    duration: '5h 10m drive',
    icon: 'M5 16h14M6.5 16v2.5M17.5 16v2.5M4 16v-3.5l2-5A2 2 0 0 1 7.9 6h8.2a2 2 0 0 1 1.9 1.5l2 5V16M4 12.5h16M7.5 14h.01M16.5 14h.01',
  },
];

export function LandingTransportTeaser() {
  const [pref, setPref] = useState<'cheapest' | 'fastest'>('cheapest');

  const recKey =
    pref === 'cheapest'
      ? LEGS.reduce((a, b) => (b.cost < a.cost ? b : a)).key
      : LEGS.reduce((a, b) => (b.mins < a.mins ? b : a)).key;

  return (
    <div className="bg-[#FFFBF4] rounded-[26px] p-5 sm:p-6 flex flex-col gap-3.5 mt-2">
      <div className="flex flex-wrap justify-between items-center gap-3 px-1 pb-1.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] tracking-[0.2em] uppercase text-[#6E5A4C]">
            Leg 1 of 3 · 4 travellers
          </span>
          <span className="text-[20px] tracking-[-0.02em] font-medium">Delhi → Jaipur</span>
        </div>
        <SegmentedControl
          ariaLabel="Sort transport preview"
          size="sm"
          trackClassName="bg-[#F1E6D8]"
          value={pref}
          onChange={setPref}
          options={[
            { value: 'cheapest', label: 'Cheapest' },
            { value: 'fastest', label: 'Least time' },
          ]}
        />
      </div>

      {LEGS.map((l) => {
        const rec = l.key === recKey;
        return (
          <div
            key={l.key}
            className="grid grid-cols-[44px_minmax(0,1fr)_auto] gap-4 items-center p-3.5 sm:p-4 rounded-[18px] border transition-colors duration-300"
            style={{
              backgroundColor: rec ? '#F7EEE3' : '#FFFBF4',
              borderColor: rec ? '#C9A584' : '#EEE3D5',
            }}
          >
            <div className="w-[44px] h-[44px] rounded-full bg-[#F1E6D8] grid place-items-center text-[#3B1A12]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={l.icon} />
              </svg>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[16px] font-medium">{l.mode}</span>
                {rec && (
                  <span className="text-[11px] tracking-[0.16em] uppercase px-2.5 py-1 rounded-full bg-[#3B1A12] text-[#FFF8EE]">
                    Recommended
                  </span>
                )}
              </div>
              <span className="text-[14px] text-[#6E5A4C]">{l.detail}</span>
            </div>
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-[17px] font-medium tracking-[-0.01em]">{l.price}</span>
              <span className="text-[13px] text-[#6E5A4C]">{l.duration}</span>
            </div>
          </div>
        );
      })}

      <div className="flex justify-between flex-wrap gap-2 pt-1 px-1.5 text-[13px] text-[#6E5A4C]">
        <span>
          {pref === 'cheapest'
            ? 'Recommended for lowest cost per person'
            : 'Recommended for shortest door-to-door time'}
        </span>
        <span>Illustrative estimates · not live fares</span>
      </div>
    </div>
  );
}
