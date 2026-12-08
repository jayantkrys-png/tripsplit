import { NextResponse } from 'next/server';
import { z } from 'zod';
import { suggestRouteStops } from '@/lib/adapters/ai';
import { fetchDestinationPhoto } from '@/lib/adapters/images';
import { errorResponse, HttpError, requireUser } from '@/lib/permissions';
import { assertRateLimit } from '@/lib/rate-limit';

const suggestSchema = z.object({
  origin: z.string().trim().min(1).max(80),
  destination: z.string().trim().min(1).max(80),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    assertRateLimit(`ai-stops:${user.id}`, 25, 60_000);
    const body = await req.json().catch(() => null);
    const parsed = suggestSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, 'Origin and destination are required.', 'VALIDATION_ERROR');
    }

    const [{ stops, source }, photoUrl] = await Promise.all([
      suggestRouteStops(parsed.data.origin, parsed.data.destination),
      fetchDestinationPhoto(parsed.data.destination),
    ]);

    return NextResponse.json({ stops, photoUrl, source });
  } catch (err) {
    return errorResponse(err);
  }
}
