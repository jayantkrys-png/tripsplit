'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { Chip, ToggleSwitch } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Dialog';
import { PrimaryPill, SecondaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Toast } from '@/components/ui/Toast';

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type SettingsTab = 'Profile' | 'Preferences' | 'Notifications' | 'Privacy & account';

export interface SettingsUser {
  id: string;
  name: string;
  email: string;
  username: string;
  upiId: string | null;
  avatarColor: string;
  defaultCurrency: string;
  travelPref: string;
  motionEnabled: boolean;
  notifPrefs: string;
  openTripsVis: string;
  friendReqPolicy: string;
  isDemo: boolean;
}

type NotifKey = 'expenses' | 'members' | 'route' | 'requests' | 'settlement';

const NOTIF_ROWS: Array<{ key: NotifKey; label: string; desc: string }> = [
  { key: 'expenses', label: 'New expenses', desc: 'When someone adds or updates a trip expense' },
  { key: 'members', label: 'Members & leaves', desc: 'When someone joins or leaves a trip' },
  { key: 'route', label: 'Route changes', desc: 'When stops change and legs need confirmation' },
  { key: 'requests', label: 'Requests', desc: 'Friend requests and open-trip join requests' },
  { key: 'settlement', label: 'Trip closure', desc: 'When an admin closes a trip for settlement' },
];

function parseNotifPrefs(raw: string): Record<NotifKey, boolean> {
  try {
    const parsed = JSON.parse(raw) as Partial<Record<NotifKey, boolean>>;
    return {
      expenses: parsed.expenses ?? true,
      members: parsed.members ?? true,
      route: parsed.route ?? true,
      requests: parsed.requests ?? true,
      settlement: parsed.settlement ?? true,
    };
  } catch {
    return {
      expenses: true,
      members: true,
      route: true,
      requests: true,
      settlement: true,
    };
  }
}

export function SettingsClient({ initialUser }: { initialUser: SettingsUser }) {
  const router = useRouter();
  const [tab, setTab] = useState<SettingsTab>('Profile');
  const [name, setName] = useState(initialUser.name);
  const [username, setUsername] = useState(initialUser.username);
  const [upiId, setUpiId] = useState(initialUser.upiId ?? '');
  const [defaultCurrency, setDefaultCurrency] = useState(initialUser.defaultCurrency);
  const [travelPref, setTravelPref] = useState(initialUser.travelPref);
  const [motionEnabled, setMotionEnabled] = useState(initialUser.motionEnabled);
  const [notifPrefs, setNotifPrefs] = useState<Record<NotifKey, boolean>>(() =>
    parseNotifPrefs(initialUser.notifPrefs)
  );
  const [openTripsVis, setOpenTripsVis] = useState(initialUser.openTripsVis);
  const [friendReqPolicy, setFriendReqPolicy] = useState(initialUser.friendReqPolicy);

  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToastState] = useState<string | null>(null);
  function setToast(msg: string | null) {
    setToastState(msg);
    if (msg) setTimeout(() => setToastState((cur) => (cur === msg ? null : cur)), 3200);
  }

  async function savePatch(patch: Record<string, unknown>, message: string) {
    setSaving(true);
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(json.error ?? 'Could not save changes.');
        return;
      }
      setToast(message);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/auth');
    router.refresh();
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      const res = await fetch('/api/me', { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(json.error ?? 'Could not delete account.');
        setDeleteOpen(false);
        return;
      }
      router.push('/');
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const initials = computeInitials(name || initialUser.name);

  return (
    <div className="max-w-[980px] mx-auto px-[clamp(16px,4vw,44px)] pt-7 pb-16 flex flex-col gap-6 ts-reveal">
      {/* Header */}
      <header className="bg-[#FFFBF4] rounded-[30px] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar initials={initials} color={initialUser.avatarColor} size="xl" />
          <div>
            <h1 className="text-[clamp(26px,3vw,36px)] leading-[1.05] tracking-[-0.04em] font-medium text-[#231510]">
              {name || initialUser.name}
            </h1>
            <p className="text-[14px] text-[#6E5A4C] mt-1">
              {initialUser.email} · @{username}
            </p>
          </div>
        </div>
        {initialUser.isDemo && (
          <span className="px-3.5 py-1.5 rounded-full bg-[#EBDDCA] text-[12px] font-medium text-[#4A372C]">
            Guest demo account
          </span>
        )}
      </header>

      <SegmentedControl
        ariaLabel="Settings sections"
        options={[
          { value: 'Profile', label: 'Profile' },
          { value: 'Preferences', label: 'Preferences' },
          { value: 'Notifications', label: 'Notifications' },
          { value: 'Privacy & account', label: 'Privacy & account' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as SettingsTab)}
      />

      {tab === 'Profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void savePatch(
              { name: name.trim(), username: username.trim(), upiId: upiId.trim() || null },
              'Profile saved.'
            );
          }}
          className="bg-[#FFFBF4] rounded-[28px] p-6 sm:p-7 flex flex-col gap-5 ts-panel-swap"
        >
          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Profile details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-[14px] text-[#4A372C]">
              Display name
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-[52px] px-4 rounded-[14px] bg-[#F6EEE4] border border-[#EADFD1] text-[#231510] text-[15px]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[14px] text-[#4A372C]">
              Email
              <input
                type="email"
                readOnly
                value={initialUser.email}
                className="h-[52px] px-4 rounded-[14px] bg-[#EFE5D8] border border-[#EADFD1] text-[#6E5A4C] text-[15px] cursor-not-allowed"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[14px] text-[#4A372C]">
              Username
              <input
                type="text"
                required
                minLength={2}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-[52px] px-4 rounded-[14px] bg-[#F6EEE4] border border-[#EADFD1] text-[#231510] text-[15px]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[14px] text-[#4A372C]">
              UPI ID (for settlements)
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@upi"
                className="h-[52px] px-4 rounded-[14px] bg-[#F6EEE4] border border-[#EADFD1] text-[#231510] text-[15px]"
              />
              <span className="text-[12px] text-[#6E5A4C]">
                Shown only to trip members who owe you at settlement.
              </span>
            </label>
          </div>
          <div className="flex justify-end pt-2">
            <PrimaryPill type="submit" busy={saving}>
              Save changes
            </PrimaryPill>
          </div>
        </form>
      )}

      {tab === 'Preferences' && (
        <section className="bg-[#FFFBF4] rounded-[28px] p-6 sm:p-7 flex flex-col gap-6 ts-panel-swap">
          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Trip &amp; interface preferences
          </h2>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-[#4A372C]">Default currency</span>
            <div className="flex flex-wrap gap-2">
              {(['INR', 'USD', 'EUR', 'GBP'] as const).map((cur) => (
                <Chip
                  key={cur}
                  selected={defaultCurrency === cur}
                  onClick={() => {
                    setDefaultCurrency(cur);
                    void savePatch({ defaultCurrency: cur }, 'Default currency updated.');
                  }}
                >
                  {cur}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-[#4A372C]">
              Default transport sorting
            </span>
            <div className="flex flex-wrap gap-2">
              {(['Cheapest', 'Fastest', 'Balanced'] as const).map((pref) => (
                <Chip
                  key={pref}
                  selected={travelPref === pref}
                  onClick={() => {
                    setTravelPref(pref);
                    void savePatch({ travelPref: pref }, 'Travel preference updated.');
                  }}
                >
                  {pref}
                </Chip>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EEE3D5]">
            <ToggleSwitch
              checked={motionEnabled}
              onChange={(next) => {
                setMotionEnabled(next);
                document.documentElement.dataset.motion = next ? 'on' : 'off';
                void savePatch({ motionEnabled: next }, 'Motion preference updated.');
              }}
              label="Interface motion"
              description="Smooth reveals and hover arches. System reduced-motion always takes priority."
            />
          </div>
        </section>
      )}

      {tab === 'Notifications' && (
        <section className="bg-[#FFFBF4] rounded-[28px] p-6 sm:p-7 flex flex-col gap-4 ts-panel-swap">
          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Notification channels
          </h2>
          <div className="divide-y divide-[#EEE3D5]">
            <div className="pb-3 grid grid-cols-[minmax(0,1fr)_80px_70px_70px] gap-2 text-[12px] uppercase tracking-[0.14em] text-[#6E5A4C]">
              <span>Event</span>
              <span className="text-center">In-app</span>
              <span className="text-center">Email</span>
              <span className="text-center">Push</span>
            </div>
            {NOTIF_ROWS.map((row) => (
              <div
                key={row.key}
                className="py-4 grid grid-cols-[minmax(0,1fr)_80px_70px_70px] gap-2 items-center"
              >
                <div>
                  <div className="text-[15px] font-medium text-[#231510]">{row.label}</div>
                  <div className="text-[13px] text-[#6E5A4C]">{row.desc}</div>
                </div>
                <div className="flex justify-center">
                  <ToggleSwitch
                    checked={notifPrefs[row.key]}
                    onChange={(next) => {
                      const updated = { ...notifPrefs, [row.key]: next };
                      setNotifPrefs(updated);
                      void savePatch({ notifPrefs: updated }, 'Notification settings updated.');
                    }}
                    label={row.label}
                  />
                </div>
                <span className="text-center text-[12px] text-[#6E5A4C]">Later</span>
                <span className="text-center text-[12px] text-[#6E5A4C]">Later</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'Privacy & account' && (
        <section className="flex flex-col gap-5 ts-panel-swap">
          <div className="bg-[#FFFBF4] rounded-[28px] p-6 sm:p-7 flex flex-col gap-5">
            <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
              Privacy
            </h2>
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-medium text-[#4A372C]">
                Who can see my open trips
              </span>
              <div className="flex flex-wrap gap-2">
                {(['Friends only', 'Nobody'] as const).map((opt) => (
                  <Chip
                    key={opt}
                    selected={openTripsVis === opt}
                    onClick={() => {
                      setOpenTripsVis(opt);
                      void savePatch({ openTripsVis: opt }, 'Open trips visibility updated.');
                    }}
                  >
                    {opt}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-medium text-[#4A372C]">
                Who can send friend requests
              </span>
              <div className="flex flex-wrap gap-2">
                {(['Anyone with my username', 'Friends of friends', 'Nobody'] as const).map(
                  (opt) => (
                    <Chip
                      key={opt}
                      selected={friendReqPolicy === opt}
                      onClick={() => {
                        setFriendReqPolicy(opt);
                        void savePatch({ friendReqPolicy: opt }, 'Friend request policy updated.');
                      }}
                    >
                      {opt}
                    </Chip>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="bg-[#FFFBF4] rounded-[28px] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[20px] font-medium text-[#231510]">Session &amp; account</h2>
              <p className="text-[14px] text-[#6E5A4C] mt-1">
                Deleting your account keeps past expense shares intact so group balances stay accurate.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SecondaryPill type="button" onClick={handleSignOut}>
                Sign out
              </SecondaryPill>
              <button
                type="button"
                disabled={initialUser.isDemo}
                onClick={() => setDeleteOpen(true)}
                className="min-h-[42px] px-5 rounded-full border border-[#B4552D] text-[14px] font-medium text-[#7B3A1D] hover:bg-[#F2DCCB] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Delete account
              </button>
            </div>
          </div>
        </section>
      )}

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        titleId="delete-account-title"
      >
        <div className="flex flex-col gap-4">
          <h2 id="delete-account-title" className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Delete your account?
          </h2>
          <p className="text-[15px] text-[#6E5A4C] leading-[1.55]">
            Your account will be deactivated and signed out. Past expense shares remain saved so your groups&apos; balances stay accurate.
          </p>
          <div className="flex justify-end gap-2.5">
            <SecondaryPill type="button" onClick={() => setDeleteOpen(false)}>
              Cancel
            </SecondaryPill>
            <PrimaryPill type="button" busy={deleting} onClick={handleDeleteAccount}>
              Confirm delete
            </PrimaryPill>
          </div>
        </div>
      </Modal>

      <Toast message={toast} />
    </div>
  );
}
