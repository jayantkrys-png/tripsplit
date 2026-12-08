'use client';

import { useEffect, useMemo, useState } from 'react';
import { TRAVEL_MODES, type TravelMode } from '@/lib/domain/itinerary';

interface MapStop {
  id: string;
  position: number;
  name: string;
  stayLabel: string;
}

interface MapLeg {
  id: string;
  fromStopId: string;
  toStopId: string;
  mode: string | null;
  distanceKm: number;
}

const KNOWN_COORDS: Record<string, [number, number]> = {
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  jaipur: [26.9124, 75.7873],
  ajmer: [26.4499, 74.6399],
  pushkar: [26.4897, 74.5511],
  udaipur: [24.5854, 73.7125],
  jodhpur: [26.2389, 73.0243],
  chittorgarh: [24.8887, 74.6269],
  kochi: [9.9312, 76.2673],
  alleppey: [9.4981, 76.3388],
  manali: [32.2432, 77.1892],
  kaza: [32.2276, 78.071],
  'north goa': [15.5494, 73.7535],
  'south goa': [15.205, 74.027],
  goa: [15.2993, 74.124],
  srinagar: [34.0837, 74.7973],
  pahalgam: [34.0161, 75.315],
  mumbai: [19.076, 72.8777],
  pune: [18.5204, 73.8567],
  lonavala: [18.7557, 73.4091],
  kolhapur: [16.705, 74.2433],
  ratnagiri: [16.9902, 73.312],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  mysuru: [12.2958, 76.6394],
  coorg: [12.3375, 75.8069],
  chikmagalur: [13.3161, 75.772],
  ooty: [11.4102, 76.695],
  hampi: [15.335, 76.46],
  chandigarh: [30.7333, 76.7794],
  shimla: [31.1048, 77.1734],
  kullu: [31.9579, 77.1095],
  kasol: [32.01, 77.315],
  leh: [34.1526, 77.5771],
  munnar: [10.0889, 77.0595],
  thekkady: [9.6031, 77.1615],
  varkala: [8.7379, 76.7163],
  haridwar: [29.9457, 78.1642],
  rishikesh: [30.0869, 78.2676],
  dehradun: [30.3165, 78.0322],
  mussoorie: [30.4598, 78.0644],
  patna: [25.5941, 85.1376],
  rajgir: [25.0289, 85.4214],
  'bodh gaya': [24.6961, 84.9912],
  varanasi: [25.3176, 82.9739],
  darjeeling: [27.041, 88.2663],
  gulmarg: [34.0484, 74.3805],
  sonamarg: [34.2996, 75.293],
  paris: [48.8566, 2.3522],
  nice: [43.7102, 7.262],
  lyon: [45.764, 4.8357],
  tokyo: [35.6762, 139.6503],
  kyoto: [35.0116, 135.7681],
  osaka: [34.6937, 135.5023],
};

export function RouteMap({ stops, legs }: { stops: MapStop[]; legs: MapLeg[] }) {
  const [coords, setCoords] = useState<Record<string, [number, number]>>({});
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function resolveMissing() {
      const next: Record<string, [number, number]> = {};
      await Promise.all(
        stops.map(async (s, i) => {
          const key = s.name.trim().toLowerCase();
          if (KNOWN_COORDS[key]) {
            next[s.id] = KNOWN_COORDS[key];
            return;
          }
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
                s.name
              )}`
            );
            if (res.ok) {
              const arr = (await res.json()) as Array<{ lat: string; lon: string }>;
              if (arr[0]) {
                next[s.id] = [Number(arr[0].lat), Number(arr[0].lon)];
                return;
              }
            }
          } catch {
            // ignore network errors and fall back to synthetic layout
          }
          next[s.id] = [26 + i * 1.2, 74 + (i % 2 === 0 ? 1.1 : -1.1)];
        })
      );
      if (active) setCoords(next);
    }
    void resolveMissing();
    return () => {
      active = false;
    };
  }, [stops]);

  const points = useMemo(() => {
    const valid = stops.map((s, idx) => {
      const c = coords[s.id] ?? KNOWN_COORDS[s.name.trim().toLowerCase()] ?? [26 + idx, 74 + idx];
      return { stop: s, lat: c[0], lon: c[1] };
    });
    if (valid.length === 0) return [];

    const lats = valid.map((p) => p.lat);
    const lons = valid.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const latSpan = Math.max(0.5, maxLat - minLat);
    const lonSpan = Math.max(0.5, maxLon - minLon);

    return valid.map((p) => ({
      stop: p.stop,
      x: 56 + ((p.lon - minLon) / lonSpan) * 448,
      y: 206 - ((p.lat - minLat) / latSpan) * 156,
    }));
  }, [stops, coords]);

  const pointById = new Map(points.map((p) => [p.stop.id, p]));
  const selected = points.find((p) => p.stop.id === selectedStopId) ?? points[0] ?? null;

  const googleMapsUrl =
    stops.length >= 2
      ? `https://www.google.com/maps/dir/${stops.map((s) => encodeURIComponent(s.name)).join('/')}`
      : null;

  return (
    <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-medium tracking-[-0.03em] text-[#231510]">
            Route map
          </h2>
          <p className="text-[13px] text-[#6E5A4C]">
            Click any stop pin to inspect its leg details.
          </p>
        </div>
        {googleMapsUrl && (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-[38px] px-4 rounded-full border border-[#D6C6B3] text-[13px] font-medium text-[#231510] hover:bg-[#F3EADF] transition-colors"
          >
            Open in Google Maps ↗
          </a>
        )}
      </div>

      <div className="relative rounded-[20px] bg-[#F3EADF] border border-[#E6D9C8] overflow-hidden">
        <svg
          viewBox="0 0 560 250"
          role="img"
          aria-label="Multi-stop trip route map"
          className="w-full h-[230px] block"
        >
          {/* Subtle grid lines */}
          <g stroke="#E6D9C8" strokeWidth="1" opacity="0.7">
            <line x1="0" y1="62" x2="560" y2="62" />
            <line x1="0" y1="125" x2="560" y2="125" />
            <line x1="0" y1="188" x2="560" y2="188" />
            <line x1="140" y1="0" x2="140" y2="250" />
            <line x1="280" y1="0" x2="280" y2="250" />
            <line x1="420" y1="0" x2="420" y2="250" />
          </g>

          {/* Legs */}
          {legs.map((leg) => {
            const from = pointById.get(leg.fromStopId);
            const to = pointById.get(leg.toStopId);
            if (!from || !to) return null;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2 - 14;
            const modeLabel = leg.mode
              ? TRAVEL_MODES[leg.mode as TravelMode]?.label ?? leg.mode
              : 'Mode needed';

            return (
              <g key={leg.id}>
                <path
                  d={`M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`}
                  fill="none"
                  stroke={leg.mode ? '#7B3A1D' : '#C28A5C'}
                  strokeWidth="2.5"
                  strokeDasharray={leg.mode ? undefined : '5 5'}
                />
                <text
                  x={mx}
                  y={my - 4}
                  textAnchor="middle"
                  className="fill-[#6E5A4C] text-[10px] font-medium"
                >
                  {modeLabel} · {leg.distanceKm} km
                </text>
              </g>
            );
          })}

          {/* Stop pins */}
          {points.map((p, idx) => {
            const isSel = selected?.stop.id === p.stop.id;
            return (
              <g
                key={p.stop.id}
                onClick={() => setSelectedStopId(p.stop.id)}
                className="cursor-pointer"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSel ? 13 : 10}
                  fill={isSel ? '#3B1A12' : '#7B3A1D'}
                  stroke="#FFFBF4"
                  strokeWidth="3"
                />
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  className="fill-[#FFF8EE] text-[10px] font-medium"
                >
                  {idx + 1}
                </text>
                <text
                  x={p.x}
                  y={p.y + 26}
                  textAnchor="middle"
                  className="fill-[#231510] text-[11px] font-medium"
                >
                  {p.stop.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selected && (
        <div className="flex items-center justify-between text-[13px] text-[#6E5A4C] px-1">
          <span>
            <strong className="text-[#231510] font-medium">{selected.stop.name}</strong> ·{' '}
            {selected.stop.stayLabel}
          </span>
          <span>Coordinates via OpenStreetMap</span>
        </div>
      )}
    </div>
  );
}
