'use client';

import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface PillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'brown' | 'cream' | 'sand';
  size?: 'md' | 'lg';
  busy?: boolean;
  icon?: ReactNode;
}

export function PrimaryPill({
  children,
  variant = 'brown',
  size = 'md',
  busy = false,
  icon,
  className = '',
  disabled,
  type = 'button',
  ...rest
}: PillProps) {
  const isBrown = variant === 'brown';
  const isCream = variant === 'cream';

  const bgClass = isBrown
    ? 'bg-[#3B1A12] text-[#FFF8EE] hover:bg-[#6B2F17]'
    : isCream
    ? 'bg-[#FFF8EE] text-[#231510] hover:bg-[#F1E6D8]'
    : 'border border-[#3B1A12] bg-[#F7EFE5] text-[#231510] hover:bg-[#EFE2D2]';

  const padClass =
    size === 'lg'
      ? 'pl-7 pr-[7px] py-[7px] text-[17px] gap-5 min-h-[54px]'
      : 'pl-[22px] pr-[6px] py-[6px] text-[15px] gap-4 min-h-[46px]';

  const circleSize = size === 'lg' ? 'w-[42px] h-[42px]' : 'w-[36px] h-[36px]';
  const circleBg = isBrown ? 'bg-[#FFF8EE] text-[#3B1A12]' : 'bg-[#3B1A12] text-[#FFF8EE]';
  const dotBg = isBrown ? 'bg-[#3B1A12]' : 'bg-[#FFF8EE]';

  return (
    <button
      type={type}
      disabled={disabled || busy}
      className={`inline-flex items-center justify-between rounded-full font-medium transition-colors duration-300 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${bgClass} ${padClass} ${className}`}
      {...rest}
    >
      <span>{children}</span>
      <span className={`${circleSize} rounded-full grid place-items-center shrink-0 ${circleBg}`}>
        {busy ? (
          <span className="w-4 h-4 rounded-full border-2 border-[#3B1A12] border-t-transparent animate-spin" />
        ) : icon ? (
          icon
        ) : (
          <span className={`w-[6px] h-[6px] rounded-full ${dotBg}`} />
        )}
      </span>
    </button>
  );
}

interface PillLinkProps {
  href: string;
  children: ReactNode;
  variant?: 'brown' | 'cream' | 'sand';
  size?: 'md' | 'lg';
  icon?: ReactNode;
  className?: string;
}

export function PrimaryPillLink({
  href,
  children,
  variant = 'brown',
  size = 'md',
  icon,
  className = '',
}: PillLinkProps) {
  const isBrown = variant === 'brown';
  const isCream = variant === 'cream';

  const bgClass = isBrown
    ? 'bg-[#3B1A12] text-[#FFF8EE] hover:bg-[#6B2F17]'
    : isCream
    ? 'bg-[#FFF8EE] text-[#231510] hover:bg-[#F1E6D8]'
    : 'border border-[#3B1A12] bg-[#F7EFE5] text-[#231510] hover:bg-[#EFE2D2]';

  const padClass =
    size === 'lg'
      ? 'pl-7 pr-[7px] py-[7px] text-[17px] gap-5 min-h-[54px]'
      : 'pl-[22px] pr-[6px] py-[6px] text-[15px] gap-4 min-h-[46px]';

  const circleSize = size === 'lg' ? 'w-[42px] h-[42px]' : 'w-[36px] h-[36px]';
  const circleBg = isBrown ? 'bg-[#FFF8EE] text-[#3B1A12]' : 'bg-[#3B1A12] text-[#FFF8EE]';
  const dotBg = isBrown ? 'bg-[#3B1A12]' : 'bg-[#FFF8EE]';

  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-between rounded-full font-medium transition-colors duration-300 ${bgClass} ${padClass} ${className}`}
    >
      <span>{children}</span>
      <span className={`${circleSize} rounded-full grid place-items-center shrink-0 ${circleBg}`}>
        {icon ? icon : <span className={`w-[6px] h-[6px] rounded-full ${dotBg}`} />}
      </span>
    </Link>
  );
}

interface SecondaryPillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  dot?: boolean;
}

export function SecondaryPill({
  children,
  dot = false,
  className = '',
  type = 'button',
  ...rest
}: SecondaryPillProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-[18px] rounded-full border border-[#D6C6B3] bg-transparent text-[#231510] text-[14px] font-medium hover:bg-[#F3EADF] transition-colors duration-250 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      {dot && <span className="w-[5px] h-[5px] rounded-full bg-[#3B1A12]" />}
      {children}
    </button>
  );
}
