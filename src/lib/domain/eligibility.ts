/**
 * Member eligibility rules for expenses based on join and leave timestamps.
 */

export interface MemberWindow {
  userId: string;
  name: string;
  joinedAt: Date;
  leftAt: Date | null;
}

export interface EligibilityDecision {
  eligible: boolean;
  reason: 'ok' | 'joined_after' | 'left_before';
  canAdminOverride: boolean;
  label: string;
}

/**
 * Compare a member's join/leave window against an expense's effective date/time.
 *
 * Rules from 05_DOMAIN_LOGIC.md:
 * - joinedAt > expenseDate -> excluded by default; admin may explicitly override.
 * - leftAt != null && leftAt <= expenseDate -> excluded; no override allowed.
 * - Otherwise -> eligible if selected.
 */
export function evaluateMemberEligibility(
  member: MemberWindow,
  expenseDate: Date
): EligibilityDecision {
  const expMs = expenseDate.getTime();
  const joinMs = member.joinedAt.getTime();

  if (member.leftAt !== null && member.leftAt.getTime() <= expMs) {
    const leftText = member.leftAt.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    return {
      eligible: false,
      reason: 'left_before',
      canAdminOverride: false,
      label: `Left from ${leftText}`,
    };
  }

  if (joinMs > expMs) {
    const joinedText = member.joinedAt.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    return {
      eligible: false,
      reason: 'joined_after',
      canAdminOverride: true,
      label: `Joined ${joinedText}, after this expense`,
    };
  }

  return {
    eligible: true,
    reason: 'ok',
    canAdminOverride: false,
    label: '',
  };
}
