'use client';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="ts-toast-in fixed left-1/2 z-[60] flex items-center gap-3 px-5 py-3.5 rounded-full bg-[#3B1A12] text-[#FFF8EE] text-[15px] max-w-[calc(100vw-32px)]"
      style={{
        bottom: 'calc(32px + var(--ts-navb, 0px))',
        boxShadow: '0 20px 40px -20px rgba(35, 21, 16, 0.6)',
      }}
    >
      <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#E0B48A] shrink-0" />
      <span>{message}</span>
    </div>
  );
}
