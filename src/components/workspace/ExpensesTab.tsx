'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { PrimaryPill } from '@/components/ui/PillButton';
import { AddExpenseDrawer, type ExpenseDraft } from './AddExpenseDrawer';
import {
  evaluateMemberEligibility,
  EXPENSE_CATEGORIES,
  formatMinor,
  formatNetMinor,
  parseToMinor,
  splitEqual,
  validateExactShares,
  type CurrencyCode,
} from '@/lib/domain';
import { buildTripDays } from '@/lib/domain/itinerary';
import type { WorkspacePayload } from '@/lib/trips';

const CAT_STYLE: Record<string, { color: string; bg: string }> = {
  Stay: { color: '#7B3A1D', bg: '#F2DCCB' },
  Food: { color: '#C28A5C', bg: '#F5E6D3' },
  Transport: { color: '#8E9A78', bg: '#E6EADF' },
  Activities: { color: '#A0714D', bg: '#F0E1D2' },
  Shopping: { color: '#6F7F5E', bg: '#E3E7DC' },
  Other: { color: '#9A8B7E', bg: '#EEE6DC' },
};

interface ExpensesTabProps {
  data: WorkspacePayload;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ExpensesTab({ data, onRefresh, onToast }: ExpensesTabProps) {
  const isClosed = data.trip.status === 'closed';
  const isAdmin = data.currentUser.role === 'admin';
  const me = data.currentUser.id;
  const currency = data.trip.currency as CurrencyCode;

  const [catFilter, setCatFilter] = useState<string>('All');
  const [draft, setDraft] = useState<ExpenseDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const memberById = new Map(data.members.map((m) => [m.userId, m]));
  const tripDays = buildTripDays(data.trip.startDate, data.trip.endDate);

  const liveExpenses = data.expenses.filter((e) => e.deletedAt === null);
  const totalMinor = liveExpenses.reduce((s, e) => s + e.amountMinor, 0);
  const myBal = data.balances.find((b) => b.userId === me) ?? {
    paidMinor: 0,
    consumedMinor: 0,
    netMinor: 0,
  };

  async function handleAiQuickFill() {
    if (!draft || !aiPrompt.trim() || aiBusy) return;
    setAiBusy(true);
    setDrawerError(null);
    try {
      const res = await fetch('/api/ai/parse-expense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId: data.trip.id, text: aiPrompt.trim() }),
      });
      if (!res.ok) {
        setDrawerError('Could not parse that sentence. Fill the fields below manually.');
        return;
      }
      const parsed = (await res.json()) as {
        title: string;
        amount: string;
        category: (typeof EXPENSE_CATEGORIES)[number];
        payerFirstName: string | null;
        participantFirstNames: string[];
      };
      const matchedPayer = parsed.payerFirstName
        ? data.members.find((m) => m.firstName.toLowerCase() === parsed.payerFirstName!.toLowerCase())
        : undefined;
      const nextSelected = { ...draft.selectedIds };
      if (parsed.participantFirstNames.length > 0) {
        const lowerSet = new Set(parsed.participantFirstNames.map((n) => n.toLowerCase()));
        for (const m of data.members) {
          nextSelected[m.userId] = lowerSet.has(m.firstName.toLowerCase());
        }
      }
      setDraft({
        ...draft,
        title: parsed.title || draft.title,
        amount: parsed.amount || draft.amount,
        category: parsed.category || draft.category,
        payerId: matchedPayer?.userId ?? draft.payerId,
        selectedIds: nextSelected,
      });
      onToast('Expense fields filled. Review the split below before saving.');
    } finally {
      setAiBusy(false);
    }
  }

  function openNewExpense() {
    if (isClosed) return;
    const defaultDate = tripDays[Math.min(3, tripDays.length - 1)]?.iso ?? '2027-02-14';
    const selected: Record<string, boolean> = {};
    data.members.forEach((m) => {
      selected[m.userId] = true;
    });
    setDrawerError(null);
    setDraft({
      editingId: null,
      version: 1,
      title: '',
      amount: '',
      category: 'Food',
      dateIso: defaultDate,
      payerId: me,
      isFixed: false,
      splitType: 'equal',
      selectedIds: selected,
      exactValues: {},
      overrideIds: {},
    });
  }

  function openEditExpense(exp: WorkspacePayload['expenses'][number]) {
    if (isClosed) return;
    const selected: Record<string, boolean> = {};
    const exacts: Record<string, string> = {};
    const overrides: Record<string, boolean> = {};
    exp.shares.forEach((sh) => {
      selected[sh.userId] = true;
      exacts[sh.userId] = String(sh.amountMinor / 100);
      if (sh.adminOverride) overrides[sh.userId] = true;
    });
    setDrawerError(null);
    setDraft({
      editingId: exp.id,
      version: exp.version,
      title: exp.title,
      amount: String(exp.amountMinor / 100),
      category: exp.category as (typeof EXPENSE_CATEGORIES)[number],
      dateIso: exp.date.slice(0, 10),
      payerId: exp.payerId,
      isFixed: exp.isFixed,
      splitType: exp.splitType,
      selectedIds: selected,
      exactValues: exacts,
      overrideIds: overrides,
    });
  }

  async function toggleRemoveRestore(exp: WorkspacePayload['expenses'][number]) {
    if (isClosed) return;
    setBusy(true);
    try {
      const endpoint = exp.deletedAt
        ? `/api/trips/${data.trip.id}/expenses/${exp.id}/restore`
        : `/api/trips/${data.trip.id}/expenses/${exp.id}`;
      const res = await fetch(endpoint, {
        method: exp.deletedAt ? 'POST' : 'DELETE',
      });
      if (!res.ok) {
        const d = await res.json();
        onToast(d.error || 'Could not update expense.');
        return;
      }
      await onRefresh();
      onToast(
        exp.deletedAt
          ? 'Expense restored · balances updated'
          : 'Expense removed · kept in history'
      );
    } finally {
      setBusy(false);
    }
  }

  // Group filtered expenses by date
  const filtered = data.expenses.filter(
    (e) => catFilter === 'All' || e.category === catFilter
  );
  const grouped: Array<{ dateIso: string; label: string; items: typeof filtered }> = [];
  for (const exp of filtered) {
    const iso = exp.date.slice(0, 10);
    let grp = grouped.find((g) => g.dateIso === iso);
    if (!grp) {
      const dayIdx = tripDays.findIndex((d) => d.iso === iso);
      const dt = new Date(`${iso}T00:00:00Z`);
      const formatted = dt.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      });
      grp = {
        dateIso: iso,
        label: dayIdx >= 0 ? `Day ${dayIdx + 1} · ${formatted}` : formatted,
        items: [],
      };
      grouped.push(grp);
    }
    grp.items.push(exp);
  }

  // Live draft calculation
  const draftCalc = (() => {
    if (!draft) return null;
    const totalMinorDraft = parseToMinor(draft.amount);
    const expDate = new Date(`${draft.dateIso}T12:00:00Z`);

    const rows = data.members.map((m) => {
      const decision = evaluateMemberEligibility(
        {
          userId: m.userId,
          name: m.name,
          joinedAt: new Date(m.joinedAt),
          leftAt: m.leftAt ? new Date(m.leftAt) : null,
        },
        expDate
      );
      const overridden = Boolean(draft.overrideIds[m.userId]);
      const allowed = decision.eligible || overridden;
      const checked = allowed && Boolean(draft.selectedIds[m.userId]);
      return { member: m, decision, overridden, allowed, checked };
    });

    const activeRows = rows.filter((r) => r.checked);
    const activeIds = activeRows.map((r) => r.member.userId);
    let shareMap: Record<string, number> = {};

    if (activeIds.length > 0) {
      if (draft.splitType === 'equal') {
        shareMap = splitEqual(totalMinorDraft, activeIds);
      } else {
        for (const uid of activeIds) {
          shareMap[uid] = parseToMinor(draft.exactValues[uid] || '0');
        }
      }
    }

    const sumMinor = Object.values(shareMap).reduce((a, b) => a + b, 0);
    const exactCheck = validateExactShares(totalMinorDraft, shareMap);
    const remainderCount =
      draft.splitType === 'equal' && activeIds.length > 0
        ? totalMinorDraft % activeIds.length
        : 0;

    let valid = false;
    let checkText = '';
    let checkSub = '';

    if (totalMinorDraft <= 0) {
      checkText = 'Enter an amount to preview shares';
    } else if (activeIds.length === 0) {
      checkText = 'Select at least one person';
    } else if (draft.splitType === 'equal') {
      valid = true;
      checkText = `${formatMinor(totalMinorDraft, currency)} split ${activeIds.length} way${
        activeIds.length === 1 ? '' : 's'
      } adds up to exactly ${formatMinor(sumMinor, currency)}`;
      if (remainderCount > 0) {
        checkSub =
          remainderCount === 1
            ? '1 leftover paisa goes to the first person in member order, so nothing is lost.'
            : `${remainderCount} leftover paise go to the first ${remainderCount} people in member order, so nothing is lost.`;
      }
    } else if (exactCheck.valid) {
      valid = true;
      checkText = `Shares add up to ${formatMinor(totalMinorDraft, currency)}`;
    } else {
      checkText =
        exactCheck.diff > 0
          ? `${formatMinor(exactCheck.diff, currency)} left to assign`
          : `${formatMinor(-exactCheck.diff, currency)} over the total`;
    }

    const payer = memberById.get(draft.payerId);
    const payerShare = shareMap[draft.payerId] ?? 0;
    const payerNote =
      valid && payer
        ? payerShare > 0
          ? `${payer.firstName}'s own ${formatMinor(payerShare, currency)} is their own spend, so they're owed ${formatMinor(totalMinorDraft - payerShare, currency)}.`
          : `${payer.firstName} isn't sharing this cost, so they're owed the full ${formatMinor(totalMinorDraft, currency)}.`
        : '';

    return {
      totalMinorDraft,
      rows,
      activeIds,
      shareMap,
      valid,
      checkText,
      checkSub,
      payerNote,
      canSave: valid && draft.title.trim().length > 0,
    };
  })();

  async function saveDraftExpense() {
    if (!draft || !draftCalc || !draftCalc.canSave) return;
    setBusy(true);
    setDrawerError(null);
    try {
      const overrideUserIds = Object.keys(draft.overrideIds).filter(
        (uid) => draft.overrideIds[uid] && draftCalc.activeIds.includes(uid)
      );
      const payload = {
        title: draft.title.trim(),
        amountMinor: draftCalc.totalMinorDraft,
        category: draft.category,
        date: draft.dateIso,
        payerId: draft.payerId,
        splitType: draft.splitType,
        isFixed: draft.isFixed,
        participantIds: draftCalc.activeIds,
        exactShares: draft.splitType === 'exact' ? draftCalc.shareMap : undefined,
        overrideUserIds,
        version: draft.editingId ? draft.version : undefined,
      };

      const url = draft.editingId
        ? `/api/trips/${data.trip.id}/expenses/${draft.editingId}`
        : `/api/trips/${data.trip.id}/expenses`;

      const res = await fetch(url, {
        method: draft.editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(draft.editingId ? { 'If-Match': String(draft.version) } : {}),
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.status === 409) {
        setDraft(null);
        setConflictMsg(json.error || 'Someone else edited this expense while you were editing it.');
        return;
      }
      if (!res.ok) {
        setDrawerError(json.error || 'Could not save expense.');
        return;
      }

      const savedTitle = draft.title.trim();
      setDraft(null);
      setCatFilter('All');
      await onRefresh();
      onToast(`${savedTitle} saved · balances updated`);
    } finally {
      setBusy(false);
    }
  }

  const maxAbsNet = Math.max(1, ...data.balances.map((b) => Math.abs(b.netMinor)));

  return (
    <div className="ts-panel-swap flex flex-col gap-5">
      {conflictMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3.5 px-5 py-4 rounded-[20px] bg-[#F2DCCB] border border-[#E2BFA4]"
        >
          <div className="flex flex-col gap-0.5">
            <span className="text-[15px] font-medium text-[#5A2410]">{conflictMsg}</span>
            <span className="text-[14px] text-[#7A4A33]">
              Review the latest ledger before trying again.
            </span>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onRefresh();
              setConflictMsg(null);
            }}
            className="h-[40px] px-4.5 rounded-full bg-[#5A2410] text-[#FFF8EE] text-[14px] font-medium cursor-pointer"
          >
            Reload latest
          </button>
        </div>
      )}

      {/* 4 compact stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Trip total', value: formatMinor(totalMinor, currency), color: '#231510' },
          { label: 'You paid', value: formatMinor(myBal.paidMinor, currency), color: '#231510' },
          { label: 'Your share', value: formatMinor(myBal.consumedMinor, currency), color: '#231510' },
          {
            label: myBal.netMinor >= 0 ? "You're owed" : 'You owe',
            value: formatMinor(Math.abs(myBal.netMinor), currency),
            color: myBal.netMinor >= 0 ? '#2F5E44' : '#7B3A1D',
          },
        ].map((s) => (
          <div key={s.label} className="bg-[#FFFBF4] rounded-[22px] p-5 flex flex-col gap-2">
            <span className="text-[13px] text-[#6E5A4C]">{s.label}</span>
            <span
              className="text-[clamp(22px,2.5vw,28px)] tracking-[-0.04em] font-medium"
              style={{ color: s.color }}
            >
              {s.value}
            </span>
          </div>
        ))}
      </div>

      {/* Main ledger + Running balances */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
        <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="m-0 text-[26px] tracking-[-0.04em] font-medium">Expenses</h2>
            {!isClosed && (
              <PrimaryPill
                onClick={openNewExpense}
                icon={
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                }
              >
                Add expense
              </PrimaryPill>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter expenses by category">
            {['All', ...EXPENSE_CATEGORIES].map((cat) => (
              <Chip
                key={cat}
                selected={catFilter === cat}
                onClick={() => setCatFilter(cat)}
                className="min-h-[36px] px-3.5 text-[13px]"
              >
                {cat}
              </Chip>
            ))}
          </div>

          {grouped.length === 0 ? (
            <div className="py-10 px-3 text-center text-[#6E5A4C] text-[15px]">
              No expenses in this category yet.
            </div>
          ) : (
            grouped.map((g) => (
              <div key={g.dateIso} className="flex flex-col">
                <span className="text-[12px] tracking-[0.18em] uppercase text-[#6E5A4C] py-2.5">
                  {g.label}
                </span>
                {g.items.map((exp) => {
                  const catMeta = CAT_STYLE[exp.category] ?? CAT_STYLE.Other;
                  const payer = memberById.get(exp.payerId);
                  const myShare = exp.shares.find((sh) => sh.userId === me);
                  const canModify = !isClosed && (isAdmin || exp.payerId === me);
                  const isRemoved = exp.deletedAt !== null;

                  return (
                    <div
                      key={exp.id}
                      className="grid grid-cols-[42px_minmax(0,1fr)_auto] gap-3.5 items-center py-3.5 border-t border-[#EEE3D5]"
                      style={{ opacity: isRemoved ? 0.55 : 1 }}
                    >
                      <span
                        className="w-[42px] h-[42px] rounded-[14px] grid place-items-center"
                        style={{ backgroundColor: catMeta.bg }}
                      >
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: catMeta.color }}
                        />
                      </span>

                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-[16px] font-medium"
                            style={{ textDecoration: isRemoved ? 'line-through' : 'none' }}
                          >
                            {exp.title}
                          </span>
                          {exp.isFixed && (
                            <span className="text-[11px] tracking-[0.08em] uppercase px-2 py-0.5 rounded-full bg-[#EFE5D8] text-[#6E5A4C]">
                              Fixed cost
                            </span>
                          )}
                          {exp.hasAdminOverride && (
                            <span className="text-[11px] tracking-[0.08em] uppercase px-2 py-0.5 rounded-full bg-[#EFE5D8] text-[#6E5A4C]">
                              Admin override
                            </span>
                          )}
                          {isRemoved && (
                            <span className="text-[11px] tracking-[0.08em] uppercase px-2 py-0.5 rounded-full bg-[#F2DCCB] text-[#5A2410]">
                              Removed
                            </span>
                          )}
                        </div>
                        <span className="text-[13px] text-[#6E5A4C]">
                          {exp.category} · Paid by {payer?.firstName ?? 'Member'} ·{' '}
                          {exp.splitType === 'exact' ? 'Exact' : 'Equal'} split, {exp.shares.length}{' '}
                          {exp.shares.length === 1 ? 'person' : 'people'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="text-[17px] font-medium">
                            {formatMinor(exp.amountMinor, currency)}
                          </span>
                          <span className="text-[12px] text-[#6E5A4C]">
                            {myShare
                              ? `Your share ${formatMinor(myShare.amountMinor, currency)}`
                              : 'Not included'}
                          </span>
                        </div>
                        {canModify && (
                          <div className="flex items-center gap-1.5">
                            {!isRemoved && (
                              <button
                                type="button"
                                onClick={() => openEditExpense(exp)}
                                className="h-[34px] px-2.5 rounded-full border border-[#E6D9C8] text-[12px] text-[#3B1A12] cursor-pointer hover:bg-[#F3EADF]"
                              >
                                Edit
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => toggleRemoveRestore(exp)}
                              className="h-[34px] px-2.5 rounded-full border border-[#E6D9C8] text-[12px] text-[#7B3A1D] cursor-pointer hover:bg-[#F2DCCB]"
                            >
                              {isRemoved ? 'Restore' : 'Remove'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Right column: Running balances + If settled today */}
        <div className="flex flex-col gap-5">
          <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-1.5">
            <h2 className="m-0 mb-1 text-[22px] tracking-[-0.03em] font-medium">
              Running balances
            </h2>
            <span className="text-[13px] text-[#6E5A4C] mb-2">
              Paid minus consumed. Positive is owed money.
            </span>

            {data.balances.map((b) => {
              const m = memberById.get(b.userId);
              if (!m) return null;
              const netColor =
                b.netMinor > 0 ? '#2F5E44' : b.netMinor < 0 ? '#7B3A1D' : '#6E5A4C';
              const pct = (Math.abs(b.netMinor) / maxAbsNet) * 50;
              const barLeft = b.netMinor >= 0 ? '50%' : `${50 - pct}%`;

              return (
                <div
                  key={b.userId}
                  className="flex flex-col gap-2 py-3 border-t border-[#EEE3D5]"
                >
                  <div className="grid grid-cols-[30px_minmax(0,1fr)_auto] gap-2.5 items-center">
                    <Avatar initials={m.initials} color={m.avatarColor} size="xs" />
                    <span className="text-[15px] font-medium">
                      {m.userId === me ? `${m.firstName} (you)` : m.firstName}
                    </span>
                    <span className="text-[16px] font-medium" style={{ color: netColor }}>
                      {formatNetMinor(b.netMinor, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[12px] text-[#6E5A4C]">
                    <span>Paid {formatMinor(b.paidMinor, currency)}</span>
                    <span>Consumed {formatMinor(b.consumedMinor, currency)}</span>
                  </div>
                  <div className="h-[6px] rounded-full bg-[#EFE5D8] relative overflow-hidden">
                    <span
                      className="absolute top-0 bottom-0 rounded-full"
                      style={{ left: barLeft, width: `${pct}%`, backgroundColor: netColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-[28px] p-6 border border-[#E6D9C8] flex flex-col gap-2.5">
            <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
              If settled today
            </span>
            {data.transfersPreview.length === 0 ? (
              <div className="py-2 text-[15px] text-[#6E5A4C]">Everyone is even right now.</div>
            ) : (
              data.transfersPreview.map((t, idx) => {
                const fromM = memberById.get(t.fromUserId);
                const toM = memberById.get(t.toUserId);
                return (
                  <div
                    key={`${t.fromUserId}-${t.toUserId}-${idx}`}
                    className="flex items-center gap-2.5 text-[15px] py-2"
                  >
                    <span className="font-medium">{fromM?.firstName ?? 'Member'}</span>
                    <span className="flex-1 h-px bg-[#D6C6B3] min-w-[16px]" />
                    <span className="text-[#6E5A4C]">{formatMinor(t.amountMinor, currency)}</span>
                    <span className="flex-1 h-px bg-[#D6C6B3] min-w-[16px]" />
                    <span className="font-medium">{toM?.firstName ?? 'Member'}</span>
                  </div>
                );
              })
            )}
            <span className="text-[13px] text-[#6E5A4C] leading-[1.5]">
              Final transfers are calculated when the admin closes the trip. TripSplit never moves
              money.
            </span>
          </div>
        </div>
      </div>

      <AddExpenseDrawer
        tripName={data.trip.name}
        currency={currency}
        me={me}
        isAdmin={isAdmin}
        members={data.members}
        tripDays={tripDays}
        catStyle={CAT_STYLE}
        draft={draft}
        draftCalc={draftCalc}
        setDraft={setDraft}
        aiPrompt={aiPrompt}
        setAiPrompt={setAiPrompt}
        aiBusy={aiBusy}
        onAiQuickFill={handleAiQuickFill}
        busy={busy}
        drawerError={drawerError}
        onSave={saveDraftExpense}
      />
    </div>
  );
}
