'use client';

import { Avatar } from '@/components/ui/Avatar';
import { Chip, ToggleSwitch } from '@/components/ui/Chip';
import { CloseIconButton, Drawer } from '@/components/ui/Dialog';
import { PrimaryPill } from '@/components/ui/PillButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  EXPENSE_CATEGORIES,
  formatMinor,
  type CurrencyCode,
  type EligibilityDecision,
} from '@/lib/domain';
import type { TripDayOption } from '@/lib/domain/itinerary';
import type { WorkspacePayload } from '@/lib/trips';

export interface ExpenseDraft {
  editingId: string | null;
  version: number;
  title: string;
  amount: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  dateIso: string;
  payerId: string;
  isFixed: boolean;
  splitType: 'equal' | 'exact';
  selectedIds: Record<string, boolean>;
  exactValues: Record<string, string>;
  overrideIds: Record<string, boolean>;
}

export interface DraftCalcResult {
  rows: Array<{
    member: WorkspacePayload['members'][number];
    decision: EligibilityDecision;
    overridden: boolean;
    allowed: boolean;
    checked: boolean;
  }>;
  shareMap: Record<string, number>;
  valid: boolean;
  checkText: string;
  checkSub: string;
  payerNote: string;
  canSave: boolean;
}

interface AddExpenseDrawerProps {
  tripName: string;
  currency: CurrencyCode;
  me: string;
  isAdmin: boolean;
  members: WorkspacePayload['members'];
  tripDays: TripDayOption[];
  catStyle: Record<string, { color: string; bg: string }>;
  draft: ExpenseDraft | null;
  draftCalc: DraftCalcResult | null;
  setDraft: (d: ExpenseDraft | null) => void;
  aiPrompt: string;
  setAiPrompt: (v: string) => void;
  aiBusy: boolean;
  onAiQuickFill: () => void;
  busy: boolean;
  drawerError: string | null;
  onSave: () => void;
}

export function AddExpenseDrawer({
  tripName,
  currency,
  me,
  isAdmin,
  members,
  tripDays,
  catStyle,
  draft,
  draftCalc,
  setDraft,
  aiPrompt,
  setAiPrompt,
  aiBusy,
  onAiQuickFill,
  busy,
  drawerError,
  onSave,
}: AddExpenseDrawerProps) {
  return (
    <Drawer open={Boolean(draft)} onClose={() => setDraft(null)} titleId="expense-drawer-title">
      {draft && draftCalc && (
        <>
          <div className="flex justify-between items-start gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2.5 text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C]">
                <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-[#C28A5C]" />
                <span>{tripName}</span>
              </div>
              <h2
                id="expense-drawer-title"
                className="m-0 text-[34px] leading-[1] tracking-[-0.045em] font-medium"
              >
                {draft.editingId ? 'Edit expense' : 'Add expense'}
              </h2>
            </div>
            <CloseIconButton onClick={() => setDraft(null)} label="Close expense drawer" />
          </div>

          {!draft.editingId && (
            <div className="bg-[#F3EADF] rounded-[18px] p-3.5 flex flex-col gap-2">
              <span className="text-[12px] uppercase tracking-[0.16em] font-medium text-[#6E5A4C]">
                Quick fill (AI)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onAiQuickFill();
                    }
                  }}
                  placeholder='e.g. "Riya paid 2400 for dinner with Aman and Karan"'
                  aria-label="Describe expense in natural language"
                  className="flex-1 min-w-0 h-[42px] px-3.5 rounded-[12px] bg-[#FFFBF4] border border-[#EADFD1] text-[14px] text-[#231510]"
                />
                <button
                  type="button"
                  disabled={aiBusy || !aiPrompt.trim()}
                  onClick={onAiQuickFill}
                  className="h-[42px] px-4 rounded-full bg-[#3B1A12] text-[#FFF8EE] text-[13px] font-medium disabled:opacity-45 cursor-pointer shrink-0"
                >
                  {aiBusy ? 'Filling...' : 'Fill'}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
            <label htmlFor="exp-title" className="flex flex-col gap-2 text-[14px] font-medium">
              <span>Title</span>
              <input
                id="exp-title"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Lake-view dinner"
                className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[16px] font-normal text-[#231510] min-w-0"
              />
            </label>

            <label htmlFor="exp-amount" className="flex flex-col gap-2 text-[14px] font-medium">
              <span>Amount ({currency})</span>
              <input
                id="exp-amount"
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                inputMode="decimal"
                placeholder="0"
                className="h-[52px] px-4 rounded-[14px] border border-[#EADFD1] bg-[#F6EEE4] text-[18px] font-medium text-[#231510] min-w-0"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium">Category</span>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  selected={draft.category === cat}
                  dotColor={catStyle[cat].color}
                  onClick={() => setDraft({ ...draft, category: cat })}
                  className="min-h-[38px] px-3.5 text-[14px]"
                >
                  {cat}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium">Date</span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {tripDays.map((d) => {
                const on = draft.dateIso === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setDraft({ ...draft, dateIso: d.iso })}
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
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium">Paid by</span>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => {
                const on = draft.payerId === m.userId;
                return (
                  <button
                    key={m.userId}
                    type="button"
                    onClick={() => setDraft({ ...draft, payerId: m.userId })}
                    className="inline-flex items-center gap-2 h-[42px] pl-1.5 pr-3.5 rounded-full border text-[14px] cursor-pointer"
                    style={{
                      borderColor: on ? '#3B1A12' : '#E0D2C0',
                      backgroundColor: on ? '#3B1A12' : 'transparent',
                      color: on ? '#FFF8EE' : '#231510',
                    }}
                  >
                    <Avatar initials={m.initials} color={m.avatarColor} size="sm" />
                    <span>{m.firstName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-4 py-1 rounded-[16px] border border-[#EADFD1] bg-[#F6EEE4]">
            <ToggleSwitch
              checked={draft.isFixed}
              onChange={(next) => setDraft({ ...draft, isFixed: next })}
              label="Fixed cost"
              description="Like a hotel or tickets booked ahead for specific people."
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap justify-between items-center gap-2.5">
              <span className="text-[14px] font-medium">Split between</span>
              <SegmentedControl
                ariaLabel="Split method"
                size="sm"
                trackClassName="bg-[#EFE5D8]"
                value={draft.splitType}
                onChange={(st) => setDraft({ ...draft, splitType: st })}
                options={[
                  { value: 'equal', label: 'Equal' },
                  { value: 'exact', label: 'Exact amounts' },
                ]}
              />
            </div>

            <div className="flex flex-col rounded-[18px] border border-[#EADFD1] overflow-hidden">
              {draftCalc.rows.map((r, idx) => {
                const m = r.member;
                return (
                  <div
                    key={m.userId}
                    className={`grid grid-cols-[auto_34px_minmax(0,1fr)_auto] gap-3 items-center px-3.5 py-3 ${
                      idx > 0 ? 'border-t border-[#EEE3D5]' : ''
                    }`}
                    style={{ backgroundColor: r.allowed ? '#FFFBF4' : '#F6EEE4' }}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={r.checked}
                      aria-label={`Include ${m.name}`}
                      disabled={!r.allowed}
                      onClick={() =>
                        r.allowed &&
                        setDraft({
                          ...draft,
                          selectedIds: {
                            ...draft.selectedIds,
                            [m.userId]: !draft.selectedIds[m.userId],
                          },
                        })
                      }
                      className="w-[24px] h-[24px] rounded-[8px] border-[1.5px] grid place-items-center text-[#FFF8EE] cursor-pointer disabled:cursor-not-allowed"
                      style={{
                        borderColor: r.allowed ? '#3B1A12' : '#D6C6B3',
                        backgroundColor: r.checked ? '#3B1A12' : 'transparent',
                      }}
                    >
                      {r.checked && (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m5 12 5 5 9-10" />
                        </svg>
                      )}
                    </button>

                    <Avatar
                      initials={m.initials}
                      color={m.avatarColor}
                      size="sm"
                      faded={!r.allowed}
                    />

                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        className="text-[15px] font-medium"
                        style={{ color: r.allowed ? '#231510' : '#6E5A4C' }}
                      >
                        {m.userId === me ? `${m.firstName} (you)` : m.firstName}
                      </span>
                      {!r.decision.eligible && !r.overridden && (
                        <span className="text-[12px] text-[#7B3A1D]">{r.decision.label}</span>
                      )}
                      {isAdmin && r.decision.reason === 'joined_after' && !r.overridden && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              overrideIds: { ...draft.overrideIds, [m.userId]: true },
                              selectedIds: { ...draft.selectedIds, [m.userId]: true },
                            })
                          }
                          className="self-start text-[12px] text-[#3B1A12] underline underline-offset-2 cursor-pointer"
                        >
                          Include anyway (admin, logged)
                        </button>
                      )}
                      {r.overridden && (
                        <span className="text-[12px] text-[#2F5E44]">
                          Included by admin override · will be logged
                        </span>
                      )}
                    </div>

                    {draft.splitType === 'exact' && r.checked ? (
                      <input
                        aria-label={`Exact share for ${m.firstName}`}
                        value={draft.exactValues[m.userId] ?? ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            exactValues: {
                              ...draft.exactValues,
                              [m.userId]: e.target.value,
                            },
                          })
                        }
                        inputMode="decimal"
                        placeholder="0"
                        className="w-[96px] h-[40px] px-3 rounded-[12px] border border-[#EADFD1] bg-[#FFFBF4] text-[15px] text-right text-[#231510]"
                      />
                    ) : (
                      <span className="text-[15px] font-medium min-w-[72px] text-right">
                        {r.checked
                          ? formatMinor(draftCalc.shareMap[m.userId] ?? 0, currency)
                          : ''}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div
              aria-live="polite"
              className="flex flex-col gap-1.5 px-4 py-3.5 rounded-[16px]"
              style={{ backgroundColor: draftCalc.valid ? '#E6EADF' : '#F3EADF' }}
            >
              <span
                className="text-[14px] font-medium"
                style={{ color: draftCalc.valid ? '#2F5E44' : '#5A2410' }}
              >
                {draftCalc.checkText}
              </span>
              {draftCalc.checkSub && (
                <span className="text-[13px] text-[#4A372C] leading-[1.5]">
                  {draftCalc.checkSub}
                </span>
              )}
              {draftCalc.payerNote && (
                <span className="text-[13px] text-[#4A372C] leading-[1.5]">
                  {draftCalc.payerNote}
                </span>
              )}
            </div>
          </div>

          {drawerError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-[14px] bg-[#F2DCCB] border border-[#E2BFA4] text-[#5A2410] text-[14px]"
            >
              {drawerError}
            </div>
          )}

          <div className="flex justify-between items-center gap-4 flex-wrap mt-auto pt-2">
            <span className="text-[13px] text-[#6E5A4C]">Shares are saved with the expense.</span>
            <PrimaryPill busy={busy} disabled={!draftCalc.canSave} onClick={onSave}>
              Save expense
            </PrimaryPill>
          </div>
        </>
      )}
    </Drawer>
  );
}
