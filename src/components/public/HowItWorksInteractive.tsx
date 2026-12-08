'use client';

import { useState } from 'react';
import { formatMinor, parseToMinor, splitEqual } from '@/lib/domain';

const AV = ['#7B3A1D', '#C28A5C', '#8E9A78', '#A0714D', '#6F7F5E', '#9A8B7E'];

const FAQS = [
  [
    'Does TripSplit send or collect money?',
    'No. TripSplit calculates balances and shows clear payer → recipient → amount instructions. People pay each other outside the app, then mark transfers as paid.',
  ],
  [
    'What if someone leaves the trip early?',
    "An admin marks them as left with an effective time. They stay on earlier expenses and aren't charged for anything dated after they left.",
  ],
  [
    'Can I change the route after creating a trip?',
    "Yes. You can add, remove, insert and reorder stops at any time. When a leg's endpoints change, TripSplit asks you to confirm the travel mode for the affected legs.",
  ],
  [
    'Are transport prices live?',
    'Not yet. Comparisons show labelled estimates, and manual planning always works even when provider data is unavailable.',
  ],
  [
    'Who can edit or delete an expense?',
    'The person who paid and the trip admin. Removals are kept in history and can be restored, so nothing disappears silently.',
  ],
  [
    'How are transfers simplified?',
    "Deterministic app code matches the biggest debts with the biggest credits, removing circular debts. It keeps transfers low but doesn't promise the mathematical minimum.",
  ],
];

export function EqualSplitCalculator() {
  const [amount, setAmount] = useState('100');
  const [people, setPeople] = useState(3);

  const totalPaise = parseToMinor(amount);
  const ids = Array.from({ length: people }, (_, i) => `p${i + 1}`);
  const shareMap = splitEqual(totalPaise, ids);
  const base = Math.floor(totalPaise / people);
  const rem = totalPaise - base * people;
  const totalSum = Object.values(shareMap).reduce((a, b) => a + b, 0);

  return (
    <div className="bg-[#FFFBF4] text-[#231510] rounded-[28px] p-6 sm:p-7 flex flex-col gap-4.5">
      <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
        Try an equal split
      </span>

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
        <label htmlFor="calc-amount" className="flex flex-col gap-2 text-[14px] font-medium">
          <span>Amount (₹)</span>
          <input
            id="calc-amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            className="h-[56px] px-4 rounded-[16px] border border-[#EADFD1] bg-[#F6EEE4] text-[22px] font-medium text-[#231510] outline-none min-w-0"
          />
        </label>

        <div className="flex flex-col gap-2 text-[14px] font-medium">
          <span>People</span>
          <div className="flex items-center gap-1.5 h-[56px] px-1.5 rounded-[16px] border border-[#EADFD1] bg-[#F6EEE4]">
            <button
              type="button"
              aria-label="Decrease people"
              onClick={() => setPeople((n) => Math.max(1, n - 1))}
              className="w-[42px] h-[42px] rounded-[12px] bg-[#FFFBF4] text-[20px] text-[#3B1A12] cursor-pointer hover:bg-[#EFE5D8]"
            >
              −
            </button>
            <span className="min-w-[28px] text-center text-[20px] font-medium" aria-live="polite">
              {people}
            </span>
            <button
              type="button"
              aria-label="Increase people"
              onClick={() => setPeople((n) => Math.min(6, n + 1))}
              className="w-[42px] h-[42px] rounded-[12px] bg-[#FFFBF4] text-[20px] text-[#3B1A12] cursor-pointer hover:bg-[#EFE5D8]"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col rounded-[18px] border border-[#EADFD1] overflow-hidden">
        {ids.map((id, idx) => (
          <div
            key={id}
            className={`flex justify-between items-center px-4 py-3 text-[16px] ${
              idx > 0 ? 'border-t border-[#EEE3D5]' : ''
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span
                className="w-[28px] h-[28px] rounded-full text-[#FFF8EE] grid place-items-center text-[11px]"
                style={{ backgroundColor: AV[idx % AV.length] }}
              >
                {idx + 1}
              </span>
              <span>Person {idx + 1}</span>
            </span>
            <span className="font-medium">
              {formatMinor(shareMap[id], 'INR')}
              {idx < rem && (
                <span className="text-[12px] text-[#2F5E44] ml-2">+1 paisa</span>
              )}
            </span>
          </div>
        ))}
      </div>

      <div
        aria-live="polite"
        className="flex justify-between items-center px-4 py-3.5 rounded-[16px] bg-[#E6EADF] text-[#2F5E44] text-[15px] font-medium"
      >
        <span>Shares total</span>
        <span>{formatMinor(totalSum, 'INR')}</span>
      </div>
    </div>
  );
}

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <div className="flex flex-col">
      {FAQS.map(([q, a], i) => {
        const isOpen = openIdx === i;
        return (
          <div key={q} className="border-t border-[#E6D9C8]">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? -1 : i)}
              className="w-full flex justify-between items-center gap-4 py-5.5 text-left text-[clamp(18px,1.8vw,22px)] font-medium tracking-[-0.02em] text-[#231510] cursor-pointer min-h-[44px]"
            >
              <span>{q}</span>
              <span
                aria-hidden="true"
                className="shrink-0 w-[36px] h-[36px] rounded-full border border-[#D6C6B3] grid place-items-center text-[18px] transition-transform duration-300"
                style={{ transform: isOpen ? 'rotate(45deg)' : 'none' }}
              >
                +
              </span>
            </button>
            {isOpen && (
              <p className="m-0 pb-6 pr-12 text-[17px] leading-[1.6] text-[#6E5A4C]">{a}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
