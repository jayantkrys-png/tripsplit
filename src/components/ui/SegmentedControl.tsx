'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number | string;
  icon?: React.ReactNode;
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  trackClassName?: string;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  trackClassName = 'bg-[#EBDDCA]',
  size = 'md',
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const activeEl = btnRefs.current[value];
    if (!activeEl) return;
    setPill({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, options.length]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const heightClass = size === 'sm' ? 'min-h-[38px] px-4 text-[13px]' : 'min-h-[42px] px-5 text-[14px]';

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center gap-1 p-1 rounded-full max-w-full overflow-x-auto ${trackClassName}`}
    >
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 rounded-full bg-[#FFFBF4] pointer-events-none"
        style={{
          left: pill.left,
          width: pill.width,
          opacity: pill.ready ? 1 : 0,
          boxShadow: '0 6px 16px -10px rgba(59, 26, 18, 0.45)',
          transition: pill.ready
            ? 'left 500ms cubic-bezier(.22, 1, .36, 1), width 500ms cubic-bezier(.22, 1, .36, 1), opacity 200ms ease'
            : 'none',
        }}
      />
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[opt.value] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={opt.ariaLabel ?? opt.label}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-colors duration-300 cursor-pointer ${heightClass} ${
              active ? 'text-[#231510]' : 'text-[#5E4B3E] hover:text-[#231510]'
            }`}
          >
            {opt.icon}
            {opt.label && <span>{opt.label}</span>}
            {opt.badge !== undefined && opt.badge !== '' && Number(opt.badge) > 0 && (
              <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#7B3A1D] text-[#FFF8EE] text-[11px] grid place-items-center">
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
