/**
 * Destination & editorial photography adapter.
 * Uses the Unsplash Search API when UNSPLASH_ACCESS_KEY is configured,
 * with curated Unsplash photography URLs as an automatic, zero-key fallback.
 */

export const CURATED_PHOTOS: Record<string, string> = {
  rajasthan:
    'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1400&q=80',
  jaipur:
    'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1400&q=80',
  delhi:
    'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1400&q=80',
  pushkar:
    'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1400&q=80',
  udaipur:
    'https://images.unsplash.com/photo-1568495248636-6432b97bd949?auto=format&fit=crop&w=1400&q=80',
  ajmer:
    'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1400&q=80',
  jodhpur:
    'https://images.unsplash.com/photo-1575994532957-773da2f83eb1?auto=format&fit=crop&w=1400&q=80',
  kerala:
    'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80',
  kochi:
    'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1400&q=80',
  alleppey:
    'https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1400&q=80',
  manali:
    'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1400&q=80',
  kashmir:
    'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1400&q=80',
  goa:
    'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1400&q=80',
  mumbai:
    'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1400&q=80',
  pune:
    'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=1400&q=80',
  bengaluru:
    'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1400&q=80',
  bangalore:
    'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1400&q=80',
  coorg:
    'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=80',
  munnar:
    'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1400&q=80',
  rishikesh:
    'https://images.unsplash.com/photo-1588083949404-c4f1ed1323b3?auto=format&fit=crop&w=1400&q=80',
  varanasi:
    'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=80',
  leh:
    'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1400&q=80',
  ladakh:
    'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1400&q=80',
  shimla:
    'https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1400&q=80',
  hampi:
    'https://images.unsplash.com/photo-1600100397608-f010f423b971?auto=format&fit=crop&w=1400&q=80',
  patna:
    'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1400&q=80',
  paris:
    'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1400&q=80',
  tokyo:
    'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1400&q=80',
  bali:
    'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1400&q=80',
  roadtrip:
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1400&q=80',
  planning:
    'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80',
  friends:
    'https://images.unsplash.com/photo-1539635278303-d4002c07eae3?auto=format&fit=crop&w=1200&q=80',
  ledger:
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80',
  settle:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80',
  lake:
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80',
};

export function getCuratedDestinationPhoto(query: string): string {
  const q = query.trim().toLowerCase();
  for (const [key, url] of Object.entries(CURATED_PHOTOS)) {
    if (q.includes(key)) return url;
  }
  return CURATED_PHOTOS.roadtrip;
}

export async function fetchDestinationPhoto(query: string): Promise<string> {
  const fallback = getCuratedDestinationPhoto(query);
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) return fallback;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
      `${query} travel landscape`
    )}&orientation=landscape&per_page=1`;

    const res = await fetch(url, {
      headers: { Authorization: `Client-ID ${accessKey}` },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const json = (await res.json()) as {
      results?: Array<{ urls?: { regular?: string } }>;
    };
    return json.results?.[0]?.urls?.regular ?? fallback;
  } catch {
    return fallback;
  }
}
