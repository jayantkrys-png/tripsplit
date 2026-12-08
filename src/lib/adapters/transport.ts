import type { TravelMode } from '@/lib/domain/itinerary';

export interface TransportOption {
  mode: TravelMode;
  minutes: number;
  priceMinor: number;
  isEstimate: true;
  score: number;
}

export interface TransportComparisonResult {
  unavailable: boolean;
  distanceKm: number;
  options: TransportOption[];
}

export type TransportSortBy = 'Cheapest' | 'Fastest' | 'Balanced';

export interface TransportProviderAdapter {
  compareLeg(params: {
    fromName: string;
    toName: string;
    distanceKm: number;
    sortBy: TransportSortBy;
    simulateUnavailable?: boolean;
  }): Promise<TransportComparisonResult>;
}

function estimateMode(mode: TravelMode, distanceKm: number): { minutes: number; priceMinor: number } | null {
  switch (mode) {
    case 'train':
      return distanceKm < 40 ? null : { minutes: Math.round((distanceKm / 62) * 60 + 30), priceMinor: distanceKm * 220 };
    case 'bus':
      return { minutes: Math.round((distanceKm / 45) * 60 + 20), priceMinor: distanceKm * 260 };
    case 'cab':
      return { minutes: Math.round((distanceKm / 55) * 60), priceMinor: Math.round((distanceKm * 1300) / 3) };
    case 'flight':
      return distanceKm < 250 ? null : { minutes: 250, priceMinor: 360000 };
    case 'bike':
      return distanceKm > 300 ? null : { minutes: Math.round((distanceKm / 45) * 60), priceMinor: distanceKm * 220 };
    case 'walk':
      return distanceKm > 20 ? null : { minutes: Math.round((distanceKm / 4.5) * 60), priceMinor: 0 };
  }
}

export const mockedTransportAdapter: TransportProviderAdapter = {
  async compareLeg({ distanceKm, sortBy, simulateUnavailable }) {
    if (simulateUnavailable) {
      return {
        unavailable: true,
        distanceKm,
        options: [],
      };
    }

    const modes: TravelMode[] = ['train', 'bus', 'cab', 'flight', 'bike', 'walk'];
    const raw = modes
      .map((mode) => {
        const est = estimateMode(mode, distanceKm);
        return est ? { mode, ...est } : null;
      })
      .filter((x): x is { mode: TravelMode; minutes: number; priceMinor: number } => x !== null);

    const minP = Math.min(...raw.map((o) => o.priceMinor));
    const maxP = Math.max(...raw.map((o) => o.priceMinor));
    const minT = Math.min(...raw.map((o) => o.minutes));
    const maxT = Math.max(...raw.map((o) => o.minutes));

    const scored: TransportOption[] = raw.map((o) => ({
      mode: o.mode,
      minutes: o.minutes,
      priceMinor: Math.round(o.priceMinor / 100) * 100,
      isEstimate: true,
      score:
        (o.priceMinor - minP) / (maxP - minP || 1) +
        (o.minutes - minT) / (maxT - minT || 1),
    }));

    scored.sort((a, b) => {
      if (sortBy === 'Cheapest') return a.priceMinor - b.priceMinor;
      if (sortBy === 'Fastest') return a.minutes - b.minutes;
      return a.score - b.score;
    });

    return {
      unavailable: false,
      distanceKm,
      options: scored,
    };
  },
};
