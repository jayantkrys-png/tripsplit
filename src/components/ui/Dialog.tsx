'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  children: ReactNode;
  maxWidthClass?: string;
  dark?: boolean;
}

export function Modal({
  open,
  onClose,
  titleId,
  children,
  maxWidthClass = 'max-w-[540px]',
  dark = false,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 grid place-items-center p-5 bg-[#231510]/38 backdrop-blur-[6px]"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`ts-modal-in w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto rounded-[30px] p-6 sm:p-9 flex flex-col gap-5 outline-none ${
          dark ? 'bg-[#3B1A12] text-[#FFF8EE]' : 'bg-[#FFFBF4] text-[#231510]'
        }`}
        style={{ boxShadow: '0 40px 80px -40px rgba(35, 21, 16, 0.5)' }}
      >
        {children}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  titleId,
  children,
  maxWidthClass = 'max-w-[560px]',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-[#231510]/38 backdrop-blur-[6px]"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`ts-drawer-in w-full ${maxWidthClass} h-full overflow-y-auto bg-[#FFFBF4] text-[#231510] p-6 sm:p-9 flex flex-col gap-5 outline-none`}
        style={{ boxShadow: '-40px 0 80px -40px rgba(35, 21, 16, 0.5)' }}
      >
        {children}
      </div>
    </div>
  );
}

export function CloseIconButton({ onClick, label = 'Close' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="w-[44px] h-[44px] rounded-full border border-[#E6D9C8] bg-transparent text-[#3B1A12] grid place-items-center shrink-0 hover:bg-[#F3EADF] cursor-pointer"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}
