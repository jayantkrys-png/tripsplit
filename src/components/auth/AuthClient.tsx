'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PrimaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { CURATED_PHOTOS } from '@/lib/adapters/images';

type AuthMode = 'login' | 'signup' | 'join';

interface InvitePreview {
  id: string;
  name: string;
  joinCode: string;
  route: string[];
  dateRangeLabel: string;
  currency: string;
  memberCount: number;
  inviterFirstName: string;
  inviterInitials: string;
  inviterColor: string;
  coverImage: string;
}

export function AuthClient() {
  const router = useRouter();
  const params = useSearchParams();

  const initialModeParam = params.get('mode');
  const initialCode = params.get('code') || 'RJ7K2Q';

  const [mode, setMode] = useState<AuthMode>(
    initialModeParam === 'signup'
      ? 'signup'
      : initialModeParam === 'join'
      ? 'join'
      : 'login'
  );
  const [joinCode, setJoinCode] = useState(initialCode);
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  useEffect(() => {
    if (mode !== 'join' || !joinCode.trim()) return;
    const ctrl = new AbortController();
    fetch(`/api/join?code=${encodeURIComponent(joinCode.trim())}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => setInvitePreview(d.trip ?? null))
      .catch(() => {});
    return () => ctrl.abort();
  }, [mode, joinCode]);

  const isJoin = mode === 'join';
  const isSignup = mode === 'signup';
  const emailInvalid = Boolean(error) && !/^\S+@\S+\.\S+$/.test(email);
  const pwInvalid = Boolean(error) && password.length < 8;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (isSignup && name.trim().length < 2) {
      setError('Enter your name (at least 2 characters).');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
      setError('Enter a valid email and a password of at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      const endpoint = isSignup ? '/api/auth/signup' : '/api/auth/login';
      const payload = isSignup
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const authRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const authData = await authRes.json();
      if (!authRes.ok) {
        setError(authData.error || 'Unable to sign in.');
        return;
      }

      if (isJoin) {
        const joinRes = await fetch('/api/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ codeOrSlug: joinCode.trim() }),
        });
        const joinData = await joinRes.json();
        if (!joinRes.ok) {
          setError(joinData.error || 'Could not join trip with that code.');
          return;
        }
        router.push(`/trips/${joinData.tripId}`);
        router.refresh();
        return;
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('We lost the signal for a moment. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGuestDemo() {
    if (demoBusy) return;
    setDemoBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/guest-demo', { method: 'POST' });
      if (!res.ok) {
        setError('Demo account is unavailable right now.');
        return;
      }
      if (isJoin && invitePreview) {
        await fetch('/api/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ codeOrSlug: joinCode.trim() }),
        });
        router.push(`/trips/${invitePreview.id}`);
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5EEE4] text-[#231510] grid grid-cols-1 lg:grid-cols-2">
      <section className="flex flex-col px-5 sm:px-12 lg:px-18 py-7 gap-10">
        <Link
          href="/"
          className="text-[20px] tracking-[0.3em] font-medium text-[#7B3A1D] self-start"
        >
          TRIPSPLIT
        </Link>

        <div className="ts-panel-swap flex-1 flex flex-col justify-center gap-7 max-w-[460px] w-full mx-auto lg:mx-0">
          {isJoin && invitePreview && (
            <div className="flex items-center gap-3.5 p-2.5 pr-4.5 rounded-full bg-[#EBDDCA] self-start">
              <span
                className="w-[40px] h-[40px] rounded-full text-[#FFF8EE] grid place-items-center text-[13px] font-medium"
                style={{ backgroundColor: invitePreview.inviterColor }}
              >
                {invitePreview.inviterInitials}
              </span>
              <span className="text-[15px]">
                <strong className="font-medium">{invitePreview.inviterFirstName}</strong> invited
                you to a trip
              </span>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <h1
              className="m-0 text-[clamp(38px,4.4vw,60px)] leading-[0.98] tracking-[-0.05em] font-medium text-balance"
              style={{ fontStretch: '90%' }}
            >
              {isJoin
                ? 'Join the trip.'
                : isSignup
                ? 'Start planning together.'
                : 'Welcome back.'}
            </h1>
            <p className="m-0 text-[17px] leading-[1.6] text-[#6E5A4C]">
              {isJoin
                ? "Sign in or create an account to join. Your join time is recorded so you're only charged for costs from here on."
                : isSignup
                ? 'Create an account to start a trip and invite your people.'
                : 'Log in to see your trips, balances and plans.'}
            </p>
          </div>

          {!isJoin && (
            <div className="self-start">
              <SegmentedControl
                ariaLabel="Authentication mode"
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  setError('');
                }}
                options={[
                  { value: 'login', label: 'Log in' },
                  { value: 'signup', label: 'Sign up' },
                ]}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
            {isJoin && (
              <label htmlFor="auth-join-code" className="flex flex-col gap-2 text-[15px] font-medium">
                <span>Join code</span>
                <input
                  id="auth-join-code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="RJ7K2Q"
                  className="h-[56px] px-4.5 rounded-[16px] border border-[#EADFD1] bg-[#FFFBF4] text-[16px] font-normal tracking-[0.12em] uppercase text-[#231510]"
                />
              </label>
            )}

            {isSignup && (
              <label htmlFor="auth-name" className="flex flex-col gap-2 text-[15px] font-medium">
                <span>Your name</span>
                <input
                  id="auth-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="Riya Sharma"
                  autoComplete="name"
                  className="h-[56px] px-4.5 rounded-[16px] border border-[#EADFD1] bg-[#FFFBF4] text-[16px] font-normal text-[#231510]"
                />
              </label>
            )}

            <label htmlFor="auth-email" className="flex flex-col gap-2 text-[15px] font-medium">
              <span>Email</span>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={emailInvalid}
                className="h-[56px] px-4.5 rounded-[16px] border bg-[#FFFBF4] text-[16px] font-normal text-[#231510]"
                style={{ borderColor: emailInvalid ? '#B4552D' : '#EADFD1' }}
              />
            </label>

            <label htmlFor="auth-password" className="flex flex-col gap-2 text-[15px] font-medium">
              <span className="flex justify-between items-center">
                <span>Password</span>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() =>
                      setError('Demo accounts use password tripsplit123 (aman@example.com or riya@example.com).')
                    }
                    className="text-[14px] font-normal text-[#6E5A4C] hover:text-[#231510] cursor-pointer"
                  >
                    Forgot?
                  </button>
                )}
              </span>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="At least 8 characters"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                aria-invalid={pwInvalid}
                className="h-[56px] px-4.5 rounded-[16px] border bg-[#FFFBF4] text-[16px] font-normal text-[#231510]"
                style={{ borderColor: pwInvalid ? '#B4552D' : '#EADFD1' }}
              />
            </label>

            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-[14px] bg-[#F2DCCB] border border-[#E2BFA4] text-[#5A2410] text-[14px]"
              >
                {error}
              </div>
            )}

            <PrimaryPill type="submit" busy={busy} size="lg" className="mt-1.5 w-full">
              {busy
                ? 'Just a moment…'
                : isJoin
                ? 'Sign in & join'
                : isSignup
                ? 'Create account'
                : 'Log in'}
            </PrimaryPill>
          </form>

          <div className="flex items-center gap-3.5 text-[#6E5A4C] text-[13px]">
            <span className="flex-1 h-px bg-[#E6D9C8]" />
            <span>or</span>
            <span className="flex-1 h-px bg-[#E6D9C8]" />
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleGuestDemo}
              disabled={demoBusy}
              className="flex items-center justify-between gap-3 px-5 py-4 rounded-[20px] border border-[#D6C6B3] bg-[#FFFBF4] text-[#231510] hover:bg-[#F3EADF] transition-colors text-left cursor-pointer"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-[16px] font-medium">
                  {demoBusy ? 'Opening demo…' : 'Continue as guest demo'}
                </span>
                <span className="text-[13px] text-[#6E5A4C]">
                  Explore a seeded trip as Riya. No account needed.
                </span>
              </span>
              <span aria-hidden="true" className="text-[18px]">
                →
              </span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {!isJoin ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    setError('');
                  }}
                  className="text-[15px] text-[#6E5A4C] underline underline-offset-4 decoration-[#D6C6B3] hover:text-[#231510] cursor-pointer py-1 min-h-[44px]"
                >
                  Have a join code?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="text-[15px] text-[#6E5A4C] underline underline-offset-4 decoration-[#D6C6B3] hover:text-[#231510] cursor-pointer py-1 min-h-[44px]"
                >
                  Back to log in
                </button>
              )}
              <span className="text-[12px] text-[#6E5A4C]">
                Admin demo: <code className="text-[#3B1A12]">aman@example.com</code> /{' '}
                <code className="text-[#3B1A12]">tripsplit123</code>
              </span>
            </div>
          </div>
        </div>

        <span className="text-[13px] text-[#6E5A4C]">
          By continuing you agree to use TripSplit for trip coordination and fair ledger tracking.
        </span>
      </section>

      <section className="p-4 flex min-h-[420px] lg:min-h-screen">
        <div className="relative flex-1 rounded-[32px] overflow-hidden bg-[#C9A988]">
          <img
            src={isJoin ? CURATED_PHOTOS.rajasthan : CURATED_PHOTOS.lake}
            alt={isJoin ? 'Fort walls in Rajasthan' : 'Boat on a mountain lake'}
            className="ts-kenburns absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#231510]/40"
          />

          {isJoin && invitePreview ? (
            <div className="absolute left-5 right-5 bottom-5 max-w-[440px] p-6 rounded-[24px] bg-[#3A1A12]/60 backdrop-blur-[16px] border border-[#FFF0DE]/20 text-[#FFF8EE] flex flex-col gap-3.5">
              <span className="text-[12px] tracking-[0.22em] uppercase text-[#E0B48A]">
                Join code {invitePreview.joinCode}
              </span>
              <span className="text-[32px] leading-[1] tracking-[-0.045em] font-medium">
                {invitePreview.name}
              </span>
              <div className="flex flex-wrap items-center gap-2.5 text-[15px] text-[#FFF8EE]/90">
                {invitePreview.route.map((stop, idx) => (
                  <span key={`${stop}-${idx}`} className="flex items-center gap-2.5">
                    {idx > 0 && (
                      <span aria-hidden="true" className="w-3.5 h-px bg-[#FFF8EE]/60" />
                    )}
                    <span>{stop}</span>
                  </span>
                ))}
              </div>
              <div className="flex justify-between items-center gap-3 pt-3 border-t border-[#FFF8EE]/20 text-[14px]">
                <span>
                  {invitePreview.dateRangeLabel} · {invitePreview.memberCount} going
                </span>
                <span className="text-[#E0B48A]">{invitePreview.currency}</span>
              </div>
            </div>
          ) : (
            <div className="absolute left-5 bottom-5 max-w-[380px] p-6 rounded-[22px] bg-[#3A1A12]/55 backdrop-blur-[16px] border border-[#FFF0DE]/20 text-[#FFF8EE] flex flex-col gap-2">
              <span className="text-[12px] tracking-[0.22em] uppercase text-[#E0B48A]">
                Plan together
              </span>
              <span className="text-[22px] leading-[1.3] tracking-[-0.02em]">
                One shared place for the route, the costs and who owes whom.
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
