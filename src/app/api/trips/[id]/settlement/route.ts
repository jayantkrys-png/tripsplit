import { NextResponse } from 'next/server';
import { errorResponse, HttpError, requireTripMember, requireUser } from '@/lib/permissions';
import { getTripSettlementData } from '@/lib/trips';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await requireTripMember(id, user.id);
    const data = await getTripSettlementData(id, user.id);
    if (!data) throw new HttpError(404, 'Trip not found.', 'NOT_FOUND');
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
