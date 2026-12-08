export interface PlaceSuggestion {
  name: string;
  kind: string;
  duration: string;
  note: string;
}

export interface PlacesProviderAdapter {
  suggestForStop(stopName: string): Promise<PlaceSuggestion[]>;
}

const CURATED_PLACES: Record<string, PlaceSuggestion[]> = {
  delhi: [
    { name: 'Chandni Chowk food walk', kind: 'Food', duration: '2 h', note: 'Parathas, jalebi and chaat before the early train.' },
    { name: "Humayun's Tomb", kind: 'Heritage', duration: '1.5 h', note: 'Quiet gardens; best in the morning.' },
  ],
  jaipur: [
    { name: 'Amber Fort', kind: 'Heritage', duration: '3 h', note: 'Go early to beat the heat and crowds.' },
    { name: 'Hawa Mahal', kind: 'Heritage', duration: '1 h', note: 'Cafe rooftops opposite have the best view.' },
    { name: 'Nahargarh at sunset', kind: 'Viewpoint', duration: '2 h', note: 'Panorama over the pink city.' },
    { name: 'Jawahar Kala Kendra', kind: 'Art', duration: '1.5 h', note: 'Rotating exhibitions and a calm courtyard.' },
  ],
  ajmer: [
    { name: 'Ajmer Sharif Dargah', kind: 'Heritage', duration: '1.5 h', note: 'Cover your head; shoes at the gate.' },
    { name: 'Ana Sagar Lake', kind: 'Outdoors', duration: '1 h', note: 'A short lakeside walk between legs.' },
  ],
  pushkar: [
    { name: 'Savitri Temple hike', kind: 'Outdoors', duration: '2 h', note: 'Sunrise climb with a view over the lake.' },
    { name: 'Pushkar Lake ghats', kind: 'Culture', duration: '1 h', note: 'Evening aarti at Varaha Ghat.' },
    { name: 'Rooftop cafes', kind: 'Food', duration: '1.5 h', note: 'Falafel and lassi with a view.' },
  ],
  udaipur: [
    { name: 'Boat on Lake Pichola', kind: 'Outdoors', duration: '1 h', note: 'Sunset departures fill quickly.' },
    { name: 'City Palace', kind: 'Heritage', duration: '2.5 h', note: 'Allow time for the museum wings.' },
    { name: 'Bagore Ki Haveli show', kind: 'Culture', duration: '1 h', note: 'Folk dance at 7 pm.' },
  ],
  kochi: [
    { name: 'Fort Kochi walk', kind: 'Heritage', duration: '2 h', note: 'Chinese fishing nets and quiet lanes.' },
    { name: 'Mattancherry spice market', kind: 'Culture', duration: '1.5 h', note: 'Pepper, cardamom and old warehouses.' },
  ],
  alleppey: [
    { name: 'Backwater canoe loop', kind: 'Outdoors', duration: '3 h', note: 'Smaller canals at sunrise.' },
    { name: 'Marari beach sunset', kind: 'Outdoors', duration: '1.5 h', note: 'Quiet shore 25 minutes away.' },
  ],
};

export const mockedPlacesAdapter: PlacesProviderAdapter = {
  async suggestForStop(stopName: string): Promise<PlaceSuggestion[]> {
    const key = stopName.trim().toLowerCase();
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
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
                      text: `Suggest 4 practical places to visit or local food stops in "${stopName}" for a group trip. Return ONLY a JSON array of objects with keys: name, kind (Heritage|Food|Outdoors|Viewpoint|Culture), duration (e.g. "1.5 h"), note (max 12 words).`,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.3,
                responseMimeType: 'application/json',
              },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        if (res.ok) {
          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const arr = JSON.parse(raw) as PlaceSuggestion[];
            if (Array.isArray(arr) && arr.length > 0) {
              return arr.slice(0, 4);
            }
          }
        }
      } catch {
        // Fall through to curated local suggestions
      }
    }

    return (
      CURATED_PLACES[key] ?? [
        { name: 'Old town walk', kind: 'Culture', duration: '1.5 h', note: 'A slow loop through the market streets.' },
        { name: 'Local thali lunch', kind: 'Food', duration: '1 h', note: 'Ask your host for their favourite.' },
      ]
    );
  },
};
