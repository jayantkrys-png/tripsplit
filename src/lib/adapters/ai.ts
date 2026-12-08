import { EXPENSE_CATEGORIES } from '@/lib/domain';

export interface ParsedExpenseDraft {
  title: string;
  amount: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  payerFirstName: string | null;
  participantFirstNames: string[];
  source: 'gemini' | 'fallback';
}

const CATEGORY_KEYWORDS: Array<{
  cat: (typeof EXPENSE_CATEGORIES)[number];
  words: string[];
}> = [
  { cat: 'Stay', words: ['hotel', 'hostel', 'room', 'stay', 'resort', 'airbnb', 'villa', 'camp'] },
  { cat: 'Food', words: ['dinner', 'lunch', 'breakfast', 'food', 'cafe', 'coffee', 'chai', 'snack', 'meal', 'thali', 'drinks'] },
  { cat: 'Transport', words: ['cab', 'taxi', 'uber', 'ola', 'auto', 'train', 'bus', 'flight', 'fuel', 'petrol', 'scooter', 'rental', 'ticket'] },
  { cat: 'Activities', words: ['fort', 'museum', 'ticket', 'boat', 'safari', 'tour', 'entry', 'park', 'show'] },
  { cat: 'Shopping', words: ['shop', 'market', 'souvenir', 'gift', 'clothes', 'bazaar'] },
];

function deterministicParseExpense(
  text: string,
  memberFirstNames: string[]
): ParsedExpenseDraft {
  const lower = text.toLowerCase();

  // Extract first number (e.g. 2400, 1,200, 150.50)
  const numMatch = text.match(/(?:₹|rs\.?|inr|\$|€|£)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  const amount = numMatch ? numMatch[1].replace(/,/g, '') : '';

  // Category detection
  let category: (typeof EXPENSE_CATEGORIES)[number] = 'Other';
  for (const row of CATEGORY_KEYWORDS) {
    if (row.words.some((w) => lower.includes(w))) {
      category = row.cat;
      break;
    }
  }

  // Detect mentioned members
  const mentioned = memberFirstNames.filter((name) =>
    new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)
  );

  // Detect payer ("X paid ..." or "paid by X")
  let payerFirstName: string | null = null;
  for (const name of memberFirstNames) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (
      new RegExp(`\\b${escaped}\\s+paid\\b`, 'i').test(text) ||
      new RegExp(`\\bpaid\\s+by\\s+${escaped}\\b`, 'i').test(text)
    ) {
      payerFirstName = name;
      break;
    }
  }

  // Clean title
  let title = text
    .replace(/(?:₹|rs\.?|inr|\$|€|£)\s*[\d,]+(?:\.\d{1,2})?/gi, '')
    .replace(/\b(i|we|paid|for|with|and|by|split|between|among|in)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (title.length < 2) {
    title = `${category} expense`;
  } else {
    title = title.charAt(0).toUpperCase() + title.slice(1, 60);
  }

  return {
    title,
    amount,
    category,
    payerFirstName,
    participantFirstNames: mentioned,
    source: 'fallback',
  };
}

export async function parseNaturalExpense(
  text: string,
  memberFirstNames: string[]
): Promise<ParsedExpenseDraft> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return deterministicParseExpense(text, memberFirstNames);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const prompt = `Extract a structured group trip expense from this sentence: "${text}".
Trip members (first names): ${memberFirstNames.join(', ')}.
Allowed categories: ${EXPENSE_CATEGORIES.join(', ')}.
Return ONLY valid JSON with keys:
{
  "title": string (short 2-5 word title),
  "amount": string (numeric value only, e.g. "2400" or "150.50"),
  "category": one of the allowed categories,
  "payerFirstName": string or null (must match one of the trip members if mentioned as payer),
  "participantFirstNames": string[] (subset of trip members mentioned, or empty array if all/unspecified)
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) return deterministicParseExpense(text, memberFirstNames);
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return deterministicParseExpense(text, memberFirstNames);

    const parsed = JSON.parse(rawText) as Partial<ParsedExpenseDraft>;
    const validCat = EXPENSE_CATEGORIES.includes(
      parsed.category as (typeof EXPENSE_CATEGORIES)[number]
    )
      ? (parsed.category as (typeof EXPENSE_CATEGORIES)[number])
      : 'Other';

    return {
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Trip expense',
      amount: typeof parsed.amount === 'string' ? parsed.amount.replace(/[^\d.]/g, '') : '',
      category: validCat,
      payerFirstName:
        typeof parsed.payerFirstName === 'string' &&
        memberFirstNames.includes(parsed.payerFirstName)
          ? parsed.payerFirstName
          : null,
      participantFirstNames: Array.isArray(parsed.participantFirstNames)
        ? parsed.participantFirstNames.filter((n) => memberFirstNames.includes(n))
        : [],
      source: 'gemini',
    };
  } catch {
    return deterministicParseExpense(text, memberFirstNames);
  }
}

const CORRIDOR_SUGGESTIONS: Array<{ keywords: string[]; stops: string[] }> = [
  { keywords: ['delhi', 'jaipur', 'udaipur', 'pushkar', 'jodhpur', 'rajasthan'], stops: ['Jaipur', 'Ajmer', 'Pushkar', 'Chittorgarh'] },
  { keywords: ['mumbai', 'pune', 'goa', 'maharashtra', 'konkan'], stops: ['Lonavala', 'Pune', 'Kolhapur', 'Ratnagiri'] },
  { keywords: ['manali', 'leh', 'ladakh', 'spiti', 'kaza', 'shimla', 'chandigarh'], stops: ['Chandigarh', 'Shimla', 'Kullu', 'Kasol'] },
  { keywords: ['kochi', 'alleppey', 'munnar', 'kerala', 'trivandrum', 'varkala'], stops: ['Munnar', 'Thekkady', 'Kumarakom', 'Varkala'] },
  { keywords: ['bengaluru', 'bangalore', 'coorg', 'mysuru', 'ooty', 'hampi', 'chikmagalur'], stops: ['Mysuru', 'Coorg', 'Chikmagalur', 'Ooty'] },
  { keywords: ['rishikesh', 'haridwar', 'dehradun', 'mussoorie', 'nainital'], stops: ['Haridwar', 'Rishikesh', 'Dehradun', 'Mussoorie'] },
  { keywords: ['patna', 'gaya', 'varanasi', 'bodh gaya', 'rajgir', 'darjeeling'], stops: ['Rajgir', 'Bodh Gaya', 'Varanasi', 'Siliguri'] },
  { keywords: ['srinagar', 'kashmir', 'pahalgam', 'gulmarg'], stops: ['Gulmarg', 'Sonamarg', 'Pahalgam', 'Patnitop'] },
  { keywords: ['paris', 'nice', 'lyon', 'france', 'marseille'], stops: ['Lyon', 'Avignon', 'Marseille', 'Aix-en-Provence'] },
  { keywords: ['tokyo', 'kyoto', 'osaka', 'japan'], stops: ['Hakone', 'Mount Fuji', 'Kyoto', 'Nara'] },
];

export function getCorridorStopSuggestions(origin: string, destination: string): string[] {
  const combined = `${origin} ${destination}`.toLowerCase();
  const originLower = origin.trim().toLowerCase();
  const destLower = destination.trim().toLowerCase();

  for (const corridor of CORRIDOR_SUGGESTIONS) {
    if (corridor.keywords.some((kw) => combined.includes(kw))) {
      const filtered = corridor.stops.filter((s) => {
        const sl = s.toLowerCase();
        return sl !== originLower && sl !== destLower;
      });
      if (filtered.length > 0) return filtered.slice(0, 4);
    }
  }
  return [];
}

export async function suggestRouteStops(
  origin: string,
  destination: string
): Promise<{ stops: string[]; source: 'gemini' | 'curated' }> {
  const fallback = getCorridorStopSuggestions(origin, destination);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !origin.trim() || !destination.trim()) {
    return { stops: fallback, source: 'curated' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Suggest 3 to 4 realistic intermediate travel stops along a trip from "${origin}" to "${destination}". Do not include "${origin}" or "${destination}". Return ONLY a JSON array of short city/town names, e.g. ["Stop 1", "Stop 2", "Stop 3"].`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { stops: fallback, source: 'curated' };

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return { stops: fallback, source: 'curated' };
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      const clean = parsed
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 1)
        .map((x) => x.trim())
        .filter(
          (x) =>
            x.toLowerCase() !== origin.trim().toLowerCase() &&
            x.toLowerCase() !== destination.trim().toLowerCase()
        )
        .slice(0, 4);
      if (clean.length > 0) return { stops: clean, source: 'gemini' };
    }
    return { stops: fallback, source: 'curated' };
  } catch {
    return { stops: fallback, source: 'curated' };
  }
}
