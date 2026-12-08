'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface GuestDemoButtonProps {
  children: React.ReactNode;
  className?: string;
  redirectTo?: string;
}

export function GuestDemoButton({
  children,
  className = '',
  redirectTo = '/dashboard',
}: GuestDemoButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDemo() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/auth/guest-demo', { method: 'POST' });
      if (res.ok) {
        router.push(redirectTo);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDemo}
      disabled={busy}
      className={`cursor-pointer disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}
