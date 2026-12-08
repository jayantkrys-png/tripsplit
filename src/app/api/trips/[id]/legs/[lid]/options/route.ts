import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mockedTransportAdapter, type TransportSortBy } from '@/lib/adapters/transport';
import { errorResponse, HttpError, requireTripMember, requireUser } from '@/lib/permissions';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string; lid: string }> }
) {
  try {
    const user = await requireUser();
    const { id, lid } = await context.params;
    await requireTripMember(id, user.id);

    const leg = await prisma.leg.findUnique({
      where: { id: lid },
      include: { fromStop: true, toStop: true },
    });
    if (!leg || leg.tripId !== id) {
      throw new HttpError(404, 'Leg not found.', 'NOT_FOUND');
    }

    const { searchParams } = new URL(req.url);
    const sortParam = searchParams.get('sort');
    const sortBy: TransportSortBy =
      sortParam === 'Cheapest' || sortParam === 'Fastest' ? sortParam : 'Balanced';
    const simulateUnavailable = searchParams.get('simulateDown') === '1';

    const result = await mockedTransportAdapter.compareLeg({
      fromName: leg.fromStop.name,
      toName: leg.toStop.name,
      distanceKm: leg.distanceKm,
      sortBy,
      simulateUnavailable,
    });

    return NextResponse.json({
      fromName: leg.fromStop.name,
      toName: leg.toStop.name,
      currentMode: leg.mode,
      ...result,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
