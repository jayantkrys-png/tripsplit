import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mockedPlacesAdapter } from '@/lib/adapters/places';
import { errorResponse, HttpError, requireTripMember, requireUser } from '@/lib/permissions';

export async function GET(
  _req: Request,
  context: { params: Promise<{ sid: string }> }
) {
  try {
    const user = await requireUser();
    const { sid } = await context.params;
    const stop = await prisma.stop.findUnique({ where: { id: sid } });
    if (!stop || stop.deletedAt) {
      throw new HttpError(404, 'Stop not found.', 'NOT_FOUND');
    }

    await requireTripMember(stop.tripId, user.id);
    const suggestions = await mockedPlacesAdapter.suggestForStop(stop.name);
    return NextResponse.json({ stopName: stop.name, suggestions });
  } catch (err) {
    return errorResponse(err);
  }
}
