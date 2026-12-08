'use client';

import type { ReactNode } from 'react';

interface ChipProps {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  count?: number | string;
  dotColor?: string;
  className?: string;
}

export function Chip({
  selected = false,
  onClick,
  children,
  count,
  dotColor,
  className = '',
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full border text-[14px] font-medium transition-colors duration-200 cursor-pointer ${
        selected
          ? 'border-[#3B1A12] bg-[#3B1A12] text-[#FFF8EE]'
          : 'border-[#E0D2C0] bg-transparent text-[#231510] hover:bg-[#EFE5D8]'
      } ${className}`}
    >
      {dotColor && (
        <span
          aria-hidden="true"
          className="w-[6px] h-[6px] rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
      )}
      <span>{children}</span>
      {count !== undefined && (
        <span className={`text-[12px] ${selected ? 'text-[#FFF8EE]/80' : 'text-[#6E5A4C]'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  id?: string;
}

export function ToggleSwitch({ checked, onChange, label, description, id }: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 py-3.5 min-h-[44px] text-left cursor-pointer"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-medium text-[#231510]">{label}</span>
        {description && <span className="text-[13px] text-[#6E5A4C]">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative shrink-0 w-[46px] h-[28px] rounded-full transition-colors duration-300 ${
          checked ? 'bg-[#3B1A12]' : 'bg-[#D6C6B3]'
        }`}
      >
        <span
          className="absolute top-[3px] w-[22px] h-[22px] rounded-full bg-[#FFFBF4] transition-all duration-300"
          style={{
            left: checked ? '21px' : '3px',
            transitionTimingFunction: 'cubic-bezier(.16, .84, .24, 1)',
          }}
        />
      </span>
    </button>
  );
}
