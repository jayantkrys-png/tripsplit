/**
 * Itinerary mode definitions, distance/estimate helpers, and leg reconciliation logic.
 */

export type TravelMode = 'train' | 'bus' | 'cab' | 'flight' | 'bike' | 'walk';

export const TRAVEL_MODES: Record<
  TravelMode,
  { label: string; iconPath: string }
> = {
  train: {
    label: 'Train',
    iconPath:
      'M7 4h10a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2ZM5 10h14M8 20l2-3M16 20l-2-3M9 13.5h.01M15 13.5h.01',
  },
  bus: {
    label: 'Bus',
    iconPath:
      'M6 4h12a1 1 0 0 1 1 1v12H5V5a1 1 0 0 1 1-1ZM5 11h14M8 17v2M16 17v2M8 14h.01M16 14h.01',
  },
  cab: {
    label: 'Car / cab',
    iconPath:
      'M5 16h14M6 16l1.5-5h9l1.5 5M6 16v3M18 16v3M8.5 13.5h.01M15.5 13.5h.01M9 11l1-3h4l1 3',
  },
  flight: {
    label: 'Flight',
    iconPath:
      'M3 13l7-1 4-7h2l-2 7 5 .5 1.5-2H22l-1 4-1 4h-1.5L18 17.5l-5 .5 2 5h-2l-4-6-6-1z',
  },
  bike: {
    label: 'Bike',
    iconPath:
      'M6 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15l4-6h5l3 6M10 9 8 6H6M15 9l1-3h2',
  },
  walk: {
    label: 'Walk',
    iconPath:
      'M13 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM10 21l2-6 3 3v3M8 11l3-3 3 1 2 3M11 8l1 7',
  },
};

export const TRAVEL_MODE_KEYS = Object.keys(TRAVEL_MODES) as TravelMode[];

const KNOWN_DISTANCES: Record<string, number> = {
  'delhi|jaipur': 280,
  'jaipur|pushkar': 145,
  'jaipur|ajmer': 135,
  'ajmer|pushkar': 15,
  'pushkar|udaipur': 280,
  'ajmer|udaipur': 270,
  'delhi|pushkar': 410,
  'jaipur|udaipur': 395,
  'kochi|alleppey': 55,
  'manali|kaza': 200,
  'srinagar|gulmarg': 52,
  'srinagar|pahalgam': 90,
  'mumbai|pune': 150,
  'mumbai|lonavala': 85,
  'lonavala|pune': 65,
  'pune|kolhapur': 235,
  'kolhapur|goa': 230,
  'pune|goa': 450,
  'mumbai|goa': 585,
  'delhi|chandigarh': 250,
  'chandigarh|manali': 300,
  'delhi|manali': 530,
  'chandigarh|shimla': 115,
  'bengaluru|mysuru': 145,
  'mysuru|coorg': 120,
  'bengaluru|coorg': 265,
  'kochi|munnar': 130,
  'munnar|thekkady': 90,
  'delhi|rishikesh': 240,
  'patna|rajgir': 100,
  'rajgir|bodh gaya': 75,
  'bodh gaya|varanasi': 250,
};

/**
 * Lookup approximate leg distance in km with deterministic fallback for custom cities.
 */
export function estimateDistanceKm(fromName: string, toName: string): number {
  const a = fromName.trim().toLowerCase();
  const b = toName.trim().toLowerCase();
  return KNOWN_DISTANCES[`${a}|${b}`] ?? KNOWN_DISTANCES[`${b}|${a}`] ?? 160;
}

/**
 * Format duration minutes into "4 h 25 m".
 */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const rem = Math.round((minutes % 60) / 5) * 5;
  if (h <= 0) return `${Math.max(10, rem)} m`;
  return rem > 0 ? `${h} h ${rem} m` : `${h} h`;
}

/**
 * Reconcile consecutive stop pairs into legs, preserving modes for unchanged pairs
 * and marking newly formed endpoint pairs as null (needs mode confirmation).
 */
export function computeRebuiltLegs(
  orderedStopIds: string[],
  existingLegs: Array<{ fromStopId: string; toStopId: string; mode: string | null }>
): Array<{ fromStopId: string; toStopId: string; mode: string | null }> {
  const existingMap = new Map<string, string | null>();
  for (const leg of existingLegs) {
    existingMap.set(`${leg.fromStopId}>${leg.toStopId}`, leg.mode);
  }

  const nextLegs: Array<{ fromStopId: string; toStopId: string; mode: string | null }> = [];
  for (let i = 0; i < orderedStopIds.length - 1; i++) {
    const fromStopId = orderedStopIds[i];
    const toStopId = orderedStopIds[i + 1];
    const mode = existingMap.get(`${fromStopId}>${toStopId}`) ?? null;
    nextLegs.push({ fromStopId, toStopId, mode });
  }
  return nextLegs;
}

export interface TripDayOption {
  iso: string;
  dow: string;
  dd: string;
  full: string;
}

/**
 * Build up to 14 UTC day-selector pills between trip start and end dates.
 */
export function buildTripDays(startIso: string | null, endIso: string | null): TripDayOption[] {
  const baseStart = startIso ? new Date(startIso) : new Date('2027-02-14T00:00:00Z');
  const baseEnd = endIso ? new Date(endIso) : baseStart;
  const count = Math.min(
    14,
    Math.max(1, Math.round((baseEnd.getTime() - baseStart.getTime()) / 86400000) + 1)
  );
  return Array.from({ length: count }, (_, idx) => {
    const dt = new Date(baseStart.getTime() + idx * 86400000);
    return {
      iso: dt.toISOString().slice(0, 10),
      dow: dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }),
      dd: String(dt.getUTCDate()),
      full: dt.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      }),
    };
  });
}
