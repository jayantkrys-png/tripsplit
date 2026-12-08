'use client';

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
  const [busy, setBusy] = useState(false);

  async function handleDemo() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/auth/guest-demo', {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (res.ok) {
        window.location.assign(redirectTo);
        return;
      }
      window.location.assign('/auth');
    } catch {
      window.location.assign('/auth');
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
