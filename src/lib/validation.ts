import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(80),
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

export const createTripSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter a trip name.').max(120),
    originName: z.string().trim().min(1, 'Enter a starting place.').max(80),
    destinationName: z.string().trim().min(1, 'Enter a destination.').max(80),
    startDate: z.string().optional().nullable(),
    endDate: z.string().optional().nullable(),
    currency: z.enum(['INR', 'USD', 'EUR', 'GBP']).default('INR'),
    stops: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    travelPref: z.enum(['Cheapest', 'Fastest', 'Balanced']).optional().default('Balanced'),
    status: z.enum(['draft', 'planning', 'upcoming']).optional().default('planning'),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    { message: 'End date must be on or after the start date.', path: ['endDate'] }
  );

export const updateTripSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  membersCanInvite: z.boolean().optional(),
  requireApproval: z.boolean().optional(),
  isOpen: z.boolean().optional(),
  travelPref: z.enum(['Cheapest', 'Fastest', 'Balanced']).optional(),
});

export const joinTripSchema = z.object({
  codeOrSlug: z.string().trim().min(3, 'Enter a join code or invite slug.').max(120),
  note: z.string().trim().max(240).optional(),
});

export const updateMemberSchema = z.object({
  leftAt: z.string().datetime().nullable().optional(),
  role: z.enum(['admin', 'member']).optional(),
});

export const insertStopSchema = z.object({
  afterPosition: z.number().int().min(0),
  name: z.string().trim().min(1, 'Enter a place name.').max(80),
  arriveAt: z.string().trim().max(60).optional(),
  departAt: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(400).optional(),
  modeBefore: z.enum(['train', 'bus', 'cab', 'flight', 'bike', 'walk']).nullable().optional(),
  modeAfter: z.enum(['train', 'bus', 'cab', 'flight', 'bike', 'walk']).nullable().optional(),
});

export const updateStopSchema = z.object({
  action: z.enum(['move_up', 'move_down', 'edit', 'add_activity']).default('edit'),
  name: z.string().trim().min(1).max(80).optional(),
  arriveAt: z.string().trim().max(60).optional(),
  departAt: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(400).optional(),
  activityLabel: z.string().trim().min(1).max(100).optional(),
});

export const updateLegSchema = z.object({
  mode: z.enum(['train', 'bus', 'cab', 'flight', 'bike', 'walk']),
  version: z.number().int().min(1).optional(),
});

export const expenseWriteSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title for this expense.').max(140),
  amountMinor: z.number().int().positive('Amount must be greater than zero.'),
  category: z.enum(['Stay', 'Food', 'Transport', 'Activities', 'Shopping', 'Other']),
  date: z.string().min(8, 'Pick an expense date.'),
  payerId: z.string().min(1, 'Select who paid.'),
  splitType: z.enum(['equal', 'exact']),
  isFixed: z.boolean().optional().default(false),
  participantIds: z.array(z.string().min(1)).min(1, 'Select at least one person.'),
  exactShares: z.record(z.string(), z.number().int().nonnegative()).optional(),
  overrideUserIds: z.array(z.string()).optional().default([]),
  version: z.number().int().min(1).optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  username: z.string().trim().min(2).max(40).optional(),
  upiId: z.string().trim().max(80).nullable().optional(),
  defaultCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP']).optional(),
  travelPref: z.enum(['Cheapest', 'Fastest', 'Balanced']).optional(),
  motionEnabled: z.boolean().optional(),
  notifPrefs: z
    .object({
      expenses: z.boolean(),
      members: z.boolean(),
      route: z.boolean(),
      requests: z.boolean(),
      settlement: z.boolean(),
    })
    .optional(),
  openTripsVis: z.enum(['Friends only', 'Nobody']).optional(),
  friendReqPolicy: z.enum(['Anyone with my username', 'Friends of friends', 'Nobody']).optional(),
});
