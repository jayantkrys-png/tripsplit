'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { ToggleSwitch } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Dialog';
import { PrimaryPill, SecondaryPill } from '@/components/ui/PillButton';
import type { WorkspacePayload } from '@/lib/trips';

interface MembersTabProps {
  data: WorkspacePayload;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function MembersTab({ data, onRefresh, onToast }: MembersTabProps) {
  const isClosed = data.trip.status === 'closed';
  const isAdmin = data.currentUser.role === 'admin';
  const me = data.currentUser.id;
  const canInvite = isAdmin || data.trip.membersCanInvite;

  const [busy, setBusy] = useState(false);
  const [leaveTarget, setLeaveTarget] = useState<{
    userId: string;
    name: string;
    selectedIso: string;
  } | null>(null);

  const activeCount = data.members.filter((m) => m.leftAt === null).length;

  const tripDays = (() => {
    const start = data.trip.startDate ? new Date(data.trip.startDate) : new Date('2027-02-14T00:00:00Z');
    const end = data.trip.endDate ? new Date(data.trip.endDate) : start;
    const count = Math.min(14, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));
    return Array.from({ length: count }, (_, i) => {
      const dt = new Date(start.getTime() + i * 86400000);
      return {
        iso: dt.toISOString().slice(0, 10),
        dow: dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }),
        dd: String(dt.getUTCDate()),
      };
    });
  })();

  const inviteLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth?mode=join&code=${data.trip.joinCode}`
      : `/auth?mode=join&code=${data.trip.joinCode}`;

  async function handleSettingToggle(field: 'membersCanInvite' | 'requireApproval' | 'isOpen', val: boolean) {
    if (!isAdmin || isClosed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: val }),
      });
      if (res.ok) {
        await onRefresh();
        onToast('Trip settings updated');
      }
    } finally {
      setBusy(false);
    }
  }

  async function updateLeave(uid: string, leftAtIso: string | null, firstName: string) {
    if (!isAdmin || isClosed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/members/${uid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leftAt: leftAtIso }),
      });
      if (res.ok) {
        setLeaveTarget(null);
        await onRefresh();
        onToast(
          leftAtIso
            ? `${firstName} won't be charged from that day`
            : `${firstName} is active again`
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinRequest(rid: string, decision: 'approve' | 'decline', name: string) {
    if (!isAdmin || isClosed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${data.trip.id}/join-requests/${rid}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(decision === 'approve' ? `${name} joined, join time recorded` : `Declined ${name}'s request`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ts-panel-swap grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      {/* Members list */}
      <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-1">
        <div className="flex justify-between items-end gap-3 mb-2.5">
          <h2 className="m-0 text-[26px] tracking-[-0.04em] font-medium">Members</h2>
          <span className="text-[14px] text-[#6E5A4C]">
            {activeCount} active · {data.members.length} total
          </span>
        </div>

        {data.members.map((m) => {
          const isLeft = m.leftAt !== null;
          const joinedText = new Date(m.joinedAt).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'UTC',
          });
          const leftText = m.leftAt
            ? new Date(m.leftAt).toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                timeZone: 'UTC',
              })
            : '';

          return (
            <div
              key={m.userId}
              className="grid grid-cols-[44px_minmax(0,1fr)_auto] gap-3.5 items-center py-4 border-t border-[#EEE3D5]"
            >
              <Avatar initials={m.initials} color={m.avatarColor} size="lg" faded={isLeft} />
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[16px] font-medium">
                    {m.userId === me ? `${m.name} (you)` : m.name}
                  </span>
                  <span
                    className="text-[11px] tracking-[0.1em] uppercase px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: m.role === 'admin' ? '#3B1A12' : '#EFE5D8',
                      color: m.role === 'admin' ? '#FFF8EE' : '#6E5A4C',
                    }}
                  >
                    {m.role === 'admin' ? 'Admin' : 'Member'}
                  </span>
                </div>
                <span className="text-[13px] text-[#6E5A4C]">Joined {joinedText}</span>
                {isLeft && (
                  <span className="text-[13px] text-[#7B3A1D]">
                    Left on {leftText}. Not charged for anything after that.
                  </span>
                )}
              </div>

              {isAdmin && !isClosed && m.role !== 'admin' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    isLeft
                      ? updateLeave(m.userId, null, m.firstName)
                      : setLeaveTarget({
                          userId: m.userId,
                          name: m.firstName,
                          selectedIso: tripDays[Math.min(4, tripDays.length - 1)]?.iso ?? '2027-02-18',
                        })
                  }
                  className="h-[36px] px-3.5 rounded-full border border-[#D6C6B3] text-[13px] text-[#231510] cursor-pointer hover:bg-[#F3EADF] whitespace-nowrap"
                >
                  {isLeft ? 'Undo leave' : 'Mark as left'}
                </button>
              )}
            </div>
          );
        })}

        {!isAdmin && (
          <span className="text-[13px] text-[#6E5A4C] pt-3 border-t border-[#EEE3D5]">
            Only the trip admin can change roles or mark members as left.
          </span>
        )}
      </div>

      {/* Right column: Invite + Settings + Join Requests + Audit log */}
      <div className="flex flex-col gap-5">
        <div className="bg-[#3B1A12] text-[#FFF8EE] rounded-[28px] p-6.5 flex flex-col gap-4">
          <span className="text-[12px] tracking-[0.22em] uppercase text-[#E0B48A] font-medium">
            Invite people
          </span>
          {canInvite ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 h-[52px] pl-4.5 pr-1.5 rounded-full bg-[#FFF8EE]/10 border border-[#FFF8EE]/20">
                <span className="flex-1 text-[14px] truncate">{inviteLink}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(inviteLink).catch(() => {});
                    onToast('Invite link copied');
                  }}
                  className="h-[40px] px-4 rounded-full bg-[#FFF8EE] text-[#3B1A12] text-[14px] font-medium cursor-pointer"
                >
                  Copy link
                </button>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[14px] text-[#FFF8EE]/75">Or share the join code</span>
                <span className="text-[26px] tracking-[0.24em] font-medium">
                  {data.trip.joinCode}
                </span>
              </div>
            </div>
          ) : (
            <span className="text-[15px] leading-[1.5] text-[#FFF8EE]/82">
              The admin has turned off member invites for this trip. Ask {data.trip.creatorFirstName}{' '}
              to invite someone.
            </span>
          )}
        </div>

        {isAdmin && !isClosed && (
          <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-1">
            <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium mb-1">
              Trip settings
            </span>
            <div className="border-t border-[#EEE3D5]">
              <ToggleSwitch
                checked={data.trip.membersCanInvite}
                onChange={(v) => handleSettingToggle('membersCanInvite', v)}
                label="Members can invite"
                description="Anyone on the trip can share the link and code."
              />
            </div>
            <div className="border-t border-[#EEE3D5]">
              <ToggleSwitch
                checked={data.trip.requireApproval}
                onChange={(v) => handleSettingToggle('requireApproval', v)}
                label="Approve join requests"
                description="Friends who find this open trip must be approved."
              />
            </div>
            <div className="border-t border-[#EEE3D5]">
              <ToggleSwitch
                checked={data.trip.isOpen}
                onChange={(v) => handleSettingToggle('isOpen', v)}
                label="Open to friends"
                description="Let accepted friends see this trip in Community."
              />
            </div>
          </div>
        )}

        {isAdmin && data.joinRequests.length > 0 && (
          <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-1">
            <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium mb-2">
              Join requests
            </span>
            {data.joinRequests.map((r) => (
              <div
                key={r.id}
                className="grid grid-cols-[40px_minmax(0,1fr)] gap-3 items-center py-3.5 border-t border-[#EEE3D5]"
              >
                <Avatar initials={r.initials} color={r.avatarColor} size="md" />
                <div className="flex flex-wrap justify-between items-center gap-2.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-medium">{r.name}</span>
                    <span className="text-[13px] text-[#6E5A4C]">{r.note}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJoinRequest(r.id, 'decline', r.name)}
                      className="h-[36px] px-3.5 rounded-full border border-[#D6C6B3] text-[13px] text-[#231510] cursor-pointer"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJoinRequest(r.id, 'approve', r.name)}
                      className="h-[36px] px-3.5 rounded-full bg-[#3B1A12] text-[#FFF8EE] text-[13px] cursor-pointer"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-[28px] p-6 border border-[#E6D9C8] flex flex-col gap-1">
          <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium mb-2">
            Audit history
          </span>
          {data.auditLogs.slice(0, 8).map((l) => (
            <div
              key={l.id}
              className="flex justify-between gap-3 py-2.5 border-t border-[#EEE3D5] text-[14px]"
            >
              <span className="leading-[1.45]">{l.summary}</span>
              <span className="text-[12px] text-[#6E5A4C] whitespace-nowrap">
                {new Date(l.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'UTC',
                })}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Mark as left modal */}
      <Modal
        open={Boolean(leaveTarget)}
        onClose={() => setLeaveTarget(null)}
        titleId="leave-modal-title"
        maxWidthClass="max-w-[500px]"
      >
        {leaveTarget && (
          <>
            <h2
              id="leave-modal-title"
              className="m-0 text-[30px] leading-[1.05] tracking-[-0.045em] font-medium"
            >
              Mark {leaveTarget.name} as left
            </h2>
            <p className="m-0 text-[15px] leading-[1.6] text-[#6E5A4C]">
              Choose when leaving takes effect. They stay on earlier expenses and are excluded from
              expenses dated on or after this day. Nothing is deleted.
            </p>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {tripDays.map((d) => {
                const on = leaveTarget.selectedIso === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setLeaveTarget({ ...leaveTarget, selectedIso: d.iso })}
                    className="flex flex-col items-center gap-0.5 py-2.5 rounded-[14px] border cursor-pointer"
                    style={{
                      borderColor: on ? '#3B1A12' : '#E0D2C0',
                      backgroundColor: on ? '#3B1A12' : 'transparent',
                      color: on ? '#FFF8EE' : '#231510',
                    }}
                  >
                    <span className="text-[11px] opacity-80">{d.dow}</span>
                    <span className="text-[16px] font-medium">{d.dd}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5 flex-wrap">
              <SecondaryPill onClick={() => setLeaveTarget(null)}>Cancel</SecondaryPill>
              <PrimaryPill
                busy={busy}
                onClick={() =>
                  updateLeave(
                    leaveTarget.userId,
                    `${leaveTarget.selectedIso}T00:00:00.000Z`,
                    leaveTarget.name
                  )
                }
              >
                Confirm leave
              </PrimaryPill>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
