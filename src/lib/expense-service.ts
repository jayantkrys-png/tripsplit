import {
  evaluateMemberEligibility,
  formatMinor,
  normalizeCurrency,
  splitEqual,
  validateExactShares,
} from './domain';
import { HttpError } from './permissions';

export interface TripMemberInfo {
  userId: string;
  role: string;
  joinedAt: Date;
  leftAt: Date | null;
  user: { name: string };
}

export function resolveAndValidateExpenseShares(params: {
  members: TripMemberInfo[];
  actorRole: string;
  payerId: string;
  expenseDate: Date;
  amountMinor: number;
  splitType: 'equal' | 'exact';
  participantIds: string[];
  exactShares?: Record<string, number>;
  overrideUserIds: string[];
  currency: string;
}) {
  const {
    members,
    actorRole,
    payerId,
    expenseDate,
    amountMinor,
    splitType,
    participantIds,
    exactShares,
    overrideUserIds,
    currency,
  } = params;

  const memberById = new Map(members.map((m) => [m.userId, m]));
  if (!memberById.has(payerId)) {
    throw new HttpError(400, 'Selected payer is not a member of this trip.', 'INVALID_PAYER');
  }

  const uniqueParticipants = Array.from(new Set(participantIds));
  if (uniqueParticipants.length === 0) {
    throw new HttpError(400, 'Select at least one person.', 'NO_PARTICIPANTS');
  }

  const overrideSet = new Set(overrideUserIds);
  const effectiveOverrides: string[] = [];

  for (const uid of uniqueParticipants) {
    const member = memberById.get(uid);
    if (!member) {
      throw new HttpError(400, 'All participants must belong to this trip.', 'INVALID_PARTICIPANT');
    }

    const decision = evaluateMemberEligibility(
      {
        userId: member.userId,
        name: member.user.name,
        joinedAt: member.joinedAt,
        leftAt: member.leftAt,
      },
      expenseDate
    );

    if (!decision.eligible) {
      if (decision.reason === 'left_before') {
        throw new HttpError(
          400,
          `${member.user.name} left before this expense date and cannot be charged.`,
          'INELIGIBLE_LEAVER'
        );
      }
      if (decision.reason === 'joined_after') {
        if (!overrideSet.has(uid)) {
          throw new HttpError(
            400,
            `${member.user.name} joined after this expense date.`,
            'INELIGIBLE_LATE_JOINER'
          );
        }
        if (actorRole !== 'admin') {
          throw new HttpError(
            403,
            'Only the trip admin can override eligibility for a late joiner.',
            'FORBIDDEN_OVERRIDE'
          );
        }
        effectiveOverrides.push(uid);
      }
    }
  }

  // Sort participants in stable member order (joinedAt asc, userId asc)
  const memberOrderIndex = new Map(members.map((m, idx) => [m.userId, idx]));
  const orderedParticipants = [...uniqueParticipants].sort(
    (a, b) => (memberOrderIndex.get(a) ?? 999) - (memberOrderIndex.get(b) ?? 999)
  );

  let shareMap: Record<string, number>;
  if (splitType === 'equal') {
    shareMap = splitEqual(amountMinor, orderedParticipants);
  } else {
    const filteredExact: Record<string, number> = {};
    for (const uid of orderedParticipants) {
      filteredExact[uid] = exactShares?.[uid] ?? 0;
    }
    const validation = validateExactShares(amountMinor, filteredExact);
    if (!validation.valid) {
      const code = normalizeCurrency(currency);
      const msg =
        validation.diff > 0
          ? `${formatMinor(validation.diff, code)} left to assign`
          : `${formatMinor(-validation.diff, code)} over the total`;
      throw new HttpError(400, msg, 'EXACT_SPLIT_MISMATCH');
    }
    shareMap = filteredExact;
  }

  return {
    orderedParticipants,
    shareMap,
    overrideIds: new Set(effectiveOverrides),
    hasAdminOverride: effectiveOverrides.length > 0,
  };
}
