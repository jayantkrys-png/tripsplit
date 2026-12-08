'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PrimaryPillLink } from '@/components/ui/PillButton';

interface PublicHeaderProps {
  active?: 'landing' | 'how-it-works';
}

export function PublicHeader({ active = 'landing' }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 bg-[#F5EEE4]/86 backdrop-blur-[14px] border-b border-[#E6D9C8]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-12 h-[76px] grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* Mobile menu button (<760px) */}
        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden w-[44px] h-[44px] rounded-full border border-[#D6C6B3] bg-transparent grid place-items-center text-[#231510] cursor-pointer"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d={menuOpen ? 'M6 6l12 12M18 6 6 18' : 'M4 8h16M4 16h16'} />
          </svg>
        </button>

        {/* Desktop nav (>=760px) */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-[15px] font-medium whitespace-nowrap">
          <Link
            href="/how-it-works"
            className={active === 'how-it-works' ? 'text-[#7B3A1D]' : 'text-[#231510] hover:text-[#7B3A1D]'}
          >
            How it works
          </Link>
          <Link href="/#features" className="text-[#231510] hover:text-[#7B3A1D]">
            Features
          </Link>
          <Link href="/#open-trips" className="text-[#231510] hover:text-[#7B3A1D]">
            Open trips
          </Link>
        </nav>

        <Link
          href="/"
          className="text-[19px] md:text-[24px] tracking-[0.28em] font-medium text-[#7B3A1D] pl-[0.28em] whitespace-nowrap justify-self-center"
        >
          TRIPSPLIT
        </Link>

        <div className="flex items-center justify-end gap-5 whitespace-nowrap">
          <Link href="/auth?mode=login" className="text-[15px] text-[#6E5A4C] hover:text-[#231510] min-h-[44px] inline-flex items-center">
            Sign in
          </Link>
          <div className="hidden md:block">
            <PrimaryPillLink href="/auth?mode=signup">Get started</PrimaryPillLink>
          </div>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile menu"
          className="md:hidden flex flex-col px-5 pb-6 pt-2 border-t border-[#E6D9C8]"
        >
          <Link
            href="/how-it-works"
            onClick={() => setMenuOpen(false)}
            className="py-3.5 border-b border-[#EEE3D5] text-[18px] font-medium text-[#231510]"
          >
            How it works
          </Link>
          <Link
            href="/#features"
            onClick={() => setMenuOpen(false)}
            className="py-3.5 border-b border-[#EEE3D5] text-[18px] font-medium text-[#231510]"
          >
            Features
          </Link>
          <Link
            href="/#open-trips"
            onClick={() => setMenuOpen(false)}
            className="py-3.5 border-b border-[#EEE3D5] text-[18px] font-medium text-[#231510]"
          >
            Open trips
          </Link>
          <div className="pt-4">
            <PrimaryPillLink href="/auth?mode=signup" className="w-full">
              Get started
            </PrimaryPillLink>
          </div>
        </nav>
      )}
    </header>
  );
}
